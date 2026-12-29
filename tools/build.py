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
 ('healthcare','Healthcare','Healthcare','Videos for hospitals and doctors','Doctor interviews, animated explainers and awareness reels, made at the Apex Hospitals corporate office. Clear enough for a patient, careful enough for a doctor.'),
]
# Invitation themes: group, price tier, [key, name, what happens]. Tiers set the price in the admin page.
INVITES=[
 ('Premium weddings','premium',[('resham','Resham','Untie the ribbon and the satin parts onto a lake at dusk'),('jharokha','Jharokha','Carved wooden shutters swing open onto a palace garden'),('mor','Mor Bagh','A fan of peacock feathers parts over a moonlit lake'),('samandar','Samandar','A letter from the sea rolls up to show a beach mandap'),('sheesh','Sheesh Mahal','A wall of mirrors turns to show a hall of lights'),('makhmal','Makhmal','Break the gold seal, then scratch the card to find the date'),('baori','Baori','Light one lamp and the whole stepwell glows'),('safar','Shaadi Ki Sawari','Ride a flower-covered auto past every event'),('kitaab','Kahani','A storybook that stands up in 3D')]),
 ('Wedding functions','pop',[('haldi','Haldi Rang','Marigolds and brass pots stand up in 3D'),('mehendi','Mehendi Baagh','Henna hands, lanterns and a green pavilion'),('sagai','Angoothi','A giant ring for a Sagai, Roka or engagement'),('daawat','Shaandaar Shaam','Chandelier and stage for the reception'),('sangeet','Sangeet Raat','Dhol, spotlights and a dance floor')]),
 ('3D pop-up cards for every occasion','pop',[('mela','Birthday Mela','A circus tent, a rainbow and a cake'),('taare','Nanhe Taare','Moon and hot-air balloons for a naming day or baby shower'),('aangan','Mangal Pravesh','A house, toran and kalash for a Griha Pravesh'),('dukaan','Shubh Aarambh','A shop front and lamp for a grand opening'),('saalgirah','Saalgirah','A rose heart and candles for an anniversary'),('deepawali','Deep Utsav','Diyas, kandils and fireworks for Diwali')]),
 ('3D envelopes','pop',[('lifafa','Rajwada Lifafa','A maroon and gold envelope guests can turn and open'),('sitara','Sitara Lifafa','A midnight blue envelope under the stars'),('gubbara','Gubbara Lifafa','A bright birthday envelope with balloons'),('nyota','Nyota Lifafa','A clean envelope for openings and company events')]),
 ('Classic weddings','classic',[('mahal','Rang Mahal','Palace doors open onto a courtyard'),('genda','Genda Phool','A curtain of marigolds and a haldi mandap'),('jheel','Jheel Mahal','The couple arrives by boat at dusk'),('marusthal','Taaron Ki Raat','Desert dunes, a tent and sky lanterns'),('bagh','Bargad Bagh','A flower swing on a banyan tree'),('kamal','Kamal Sarovar','Lotus petals over a morning pond'),('girja','White Chapel','A church wedding under stained glass'),('nikah','Noor Mahal','A Nikah with carved lattice and a crescent moon'),('anand','Phulkari Khet','An Anand Karaj in a mustard field'),('kovil','Kovil','A Muhurtham with a temple tower and brass lamps')]),
 ('Classic celebrations','classic',[('janamdin','Balloon Bash','A birthday with bunting and cake'),('palna','Chanda Mama','A baby shower or naming ceremony'),('griha','Naya Ghar','A Griha Pravesh with toran and rangoli')]),
]
TIERS={'classic':'Classic','pop':'3D card or envelope','premium':'Premium'}
TIER={k:t if k!='sangeet' else 'classic' for _,t,ts in INVITES for k,*_ in ts}
ENVELOPES=['lifafa','sitara','gubbara','nyota']
PREV={'weddings':['invite-1','invite-2','invite-3','invite-5','caricature-1','caricature-2','sangeet'],'events':['decor','jungle','sangeet','tribe','blue'],
 'sports':['games','cycle','chess','goa'],'social-media':['jewel','reel64','stay','burger','elleys','blue'],'motion-graphics':['logo64','logosoul','burger'],
 'real-estate':['estate-1','estate-2','estate-3'],'music':['band'],'travel':['goa'],'healthcare':['hc-varicose','hc-vascular','hc-robot']}
# The home page ring, in order: clip, category. Wide clips stand between tall ones. Phones show the ones marked 1.
RING=[('jungle','events',1),('invite-1','weddings',1),('games','sports',1),('jewel','social-media',1),('hc-vascular','healthcare',1),('estate-2','real-estate',1),('invite-5','weddings',0),('band','music',1),('logo64','motion-graphics',1),('goa','travel',1),('decor','events',0),('cycle','sports',0),('stay','social-media',0),('caricature-1','weddings',0),('hc-prp','healthcare',0),('hc-robot','healthcare',0),('tribe','events',0),('elleys','social-media',0)]
ABOUT=['jewel','games','jungle']
def slots(src):
    """Every picture and short clip the studio can replace, for the admin page. A file used in several places changes in all of them."""
    src=Path(src); name={c[0]:c[2] for c in CATS}; where={}
    for n,c,_ in RING: where.setdefault(n,[]).append('home page ring')
    for c,ns in PREV.items():
        for n in [n for n in ns if (src/f'media/works/{n}.mp4').exists()][:3]: where.setdefault(n,[]).append(f'top of {name[c]}')
    for n in ABOUT: where.setdefault(n,[]).append('About page')
    say=lambda w:', '.join(dict.fromkeys(w))[:1].upper()+', '.join(dict.fromkeys(w))[1:]
    clip=lambda n:{'path':f'media/works/{n}.mp4','name':say(where[n])}
    ring=[n for n,*_ in RING if (src/f'media/works/{n}.mp4').exists()]
    posts=[(f.stem,json.loads(f.read_text().split('\n',1)[0])['title']) for f in sorted((src/'data/blog').glob('*.html'))]
    return [('Home page 3D ring',[clip(n) for n in ring]),('Other moving clips',[clip(n) for n in where if n not in ring and (src/f'media/works/{n}.mp4').exists()]),
     ('Logo and sharing picture',[{'path':'img/logo.png','name':'Logo'},{'path':'img/favicon.png','name':'Browser tab icon'},{'path':'img/og.jpg','name':'Picture shown when the site is shared'}]),
     ('Invitation theme pictures',[{'path':f'img/invites/{k}.jpg','name':n} for _,_,ts in INVITES for k,n,_ in ts]),
     ('Blog thumbnails',[{'path':f'img/blog/{k}.jpg','name':t} for k,t in posts])]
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
    <nav id="nav" aria-label="Main">{a('index.html','Home')}<details class="drop"><summary{here}>Work</summary><div>{links}</div></details>{a('invitations.html','Invitations')}{a('about.html','About')}{a('blog/index.html','Blog')}{a('contact.html','Contact')}{login}</nav></header>'''
    opts=''.join(f'<option value="{s}">{n}</option>' for s,n,_,_,_ in CATS)+'<option value="invitations">Invitation website</option><option value="other">Something else</option>'
    from urllib.parse import quote
    def order(what,service,label='Enquire now'):
        return f'<p class="row"><button class="btn" data-enquire="{E(what)}" data-service="{service}">{label}</button><a class="btn wa" href="https://wa.me/{WA}?text={quote(f"Hi Mohit, I want to ask about: {what}.")}" target="_blank" rel="noopener">WhatsApp</a></p>'
    SEND='<p class="row"><button class="btn" value="send">Send enquiry</button><button class="btn wa" value="wa">Send on WhatsApp</button></p><p role="status"></p>'
    FOOT=f'''<footer><div><strong>F9Art by Mohit Sharma</strong><p>Video editor, motion graphics and VFX artist in Jaipur.</p></div>
    <div><a href="tel:+{WA}">+91 96106 00538</a><a href="mailto:{MAIL}">{MAIL}</a><a href="https://www.behance.net/mohitsharma111">Behance</a><a href="https://www.linkedin.com/in/mohit-sharma-792207189">LinkedIn</a></div><div><a href="about.html">About Mohit</a><a href="invitations.html">Invitation websites</a><a href="blog/index.html">Blog</a><a href="privacy.html">Privacy</a></div></footer>
    <dialog id="enquire" aria-labelledby="enqTitle"><form method="dialog"><button>Close</button></form><h2 id="enqTitle">Enquire now</h2><p id="enqAbout"></p>
    <form class="send"><label>Your name<input name="name" autocomplete="name" required maxlength="80"></label><label>Mobile number or email<input name="contact" required maxlength="200"></label><label>What do you need?<select name="service">{opts}</select></label><label>Date (optional)<input name="when" maxlength="80" placeholder="For example, 10 January"></label><label>Tell me about it<textarea name="details" rows="3" required maxlength="3000" placeholder="What is it for, how long should it be, what have you already filmed?"></textarea></label>
    {SEND}</form></dialog>
    <dialog id="player"><form method="dialog"><button>Close</button></form><p></p><div class="frame"></div></dialog>'''
    meta=f'<meta name="f9-app" content="{E(app)}">' if app else ''
    def page(file,ttl,desc,body,scripts='',head='',img='img/og.jpg',kind='website'):
        ttl,desc=E(ttl),E(desc); deep='<base href="../">' if '/' in file else ''; url=BASE+file.removesuffix('index.html')
        (OUT/file).write_text(f'''<!doctype html>
    <html lang="en">
    <head>
    <meta charset="utf-8">{deep}<meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{ttl}</title>
    <meta name="description" content="{desc}">
    <link rel="canonical" href="{url}">
    <meta property="og:title" content="{ttl}"><meta property="og:description" content="{desc}"><meta property="og:image" content="{BASE}{img}"><meta property="og:type" content="{kind}"><meta property="og:url" content="{url}"><meta name="twitter:card" content="summary_large_image">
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
        if w: grid=f'<section class="band"><h2>{len(w)} videos</h2><p>Tap any one to play it.</p><ul class="grid" data-cat="{s}">{"".join(card(x) for x in w)}</ul></section>'
        else: grid='<section class="band"><h2>Samples on request</h2><p>Doctor interviews, hospital films and awareness reels: tell me what you need.</p></section>'
        page(f'{s}.html',f'{name} video editing in Jaipur | F9Art',f'{head}. {intro}',hero+grid)
    # blog posts live in data/blog: one line of details, then the text
    posts=[]
    for f in sorted((SRC/'data/blog').glob('*.html')):
        top,text=f.read_text().split('\n',1); posts.append(json.loads(top)|{'slug':f.stem,'text':text,'min':max(2,round(len(re.sub('<[^>]+>',' ',text).split())/190))})
    lead=['wedding-invitation-website-guide','whatsapp-wedding-invitation-message','cartoon-wedding-invitation-from-photo','video-editing-cost-india']
    posts.sort(key=lambda p:(lead.index(p['slug']) if p['slug'] in lead else 9,p['date']!='2026-12-29',p['slug']))
    pcard=lambda p:f'<li><a class="post" href="blog/{p["slug"]}.html"><img src="img/blog/{p["slug"]}.jpg" alt="" width="1280" height="720" loading="lazy"><h3>{E(p["title"])}</h3></a><p>{p["min"]} min read</p></li>'
    # home
    shelves=''.join(f'<section class="shelf"><header><h2>{name}</h2><a href="{s}.html">See all {len(works[s])}</a></header><ul>{"".join(card(x) for x in works[s][:14])}</ul></section>' for s,name,_,_,_ in CATS if works[s])
    cname={c[0]:c[1] for c in CATS}; ring=json.dumps([{'name':cname[c],'href':f'{c}.html','video':f'media/works/{n}.mp4','poster':f'media/works/{n}.jpg'}|({'small':1} if small else {}) for n,c,small in RING if have(n)])
    total=sum(map(len,works.values()))
    steps=[('Share the brief','Send your footage or photos with a few lines on what you want. Links and WhatsApp are fine.'),('Get a quote','You get a clear price and a delivery date within 24 hours.'),('See the first edit','Watch it and tell me what to change.'),('Get the final files','Exported in every size you need, ready to post.')]
    faqs=[('How long does an edit take?','Reels and short promos are usually ready in 1 to 3 days. Longer videos depend on the size. You get a date with your quote.'),
     ('How is the price decided?','By the amount of footage, the final length, the graphics it needs, the deadline and the number of versions. Send a few lines about your project and you get a clear price within 24 hours.'),
     ('What do you need from me?','Your raw footage or photos, a short brief and any references you like. A logo and brand colours help if you have them.'),
     ('How do I send large video files?','Put them in a Google Drive folder and share the link. Please don\'t send raw footage as normal WhatsApp videos, because WhatsApp reduces the quality.'),
     ('How many changes can I ask for?','Two rounds of changes are included. More are possible and quoted fairly.'),
     ('How do I follow my project?','You can have a client login. It shows the stage your project is at, lets you watch each edit, leave notes at an exact second and approve it.'),
     ('How do I pay?','You get a payment request in your client account and pay by UPI. It shows what is paid and what is left.'),
     ('Which sizes will I get?','The ones you need: 9:16 for reels and status, 1:1 or 4:5 for the feed and 16:9 for YouTube and TV screens.'),
     ('Can you add music and voiceover?','Yes. For business videos, use music that is licensed for ads. Tell me where the video will be used and I will suggest what is safe.'),
     ('Can I edit an old video again?','Yes, if you have the original clips. If only the finished video is left, small changes such as trimming, new text or a new size are still possible.'),
     ('How does an invitation website work?','You choose a theme and send your details. You get a link that greets each guest by name, with your events, the map and a way to reply.'),
     ('Do you work with clients outside India?','Yes. Files move over a shared link and we talk on WhatsApp, email or a video call.')]
    ifaqs=[('Can I try a theme with our own names?','Yes, for free. Choose "Try your names" under any theme, change anything you like and see it straight away. The preview carries a line of text across it until you order.'),
     ('When do I get the link for guests?','As soon as your payment is confirmed. Until then your draft stays in your account and only you can see it.'),
     ('Can I change something after I have sent it?','Yes. Open it from your account and edit the time, venue, functions or notes. Guests see the new version on the same link. Names are fixed after payment, so message us if you spot a spelling mistake.'),
     ('Can I get it as a video too?','Yes. Every 3D envelope comes with an MP4 video, a GIF, a PDF and its own link, all in one price. They open for download as soon as your payment is confirmed. For the website themes, ask us and we make the MP4 for you.'),
     ('Can you put our cartoon on the card?','Yes. Send clear full-length photos and we turn them into a paper cut-out, or upload a cartoon you already have. It works on most wedding, function and pop-up themes.'),
     ('Will guests need an app?','No. The link opens in the browser of any recent Android phone or iPhone.'),
     ('Can each guest see their own name?','Yes. Type your guest list once and you get a separate WhatsApp message and link for every name.'),
     ('Do you make themes for haldi, mehendi and other functions?','Yes. There are separate designs for haldi, mehendi, sangeet, engagement and reception, and for birthdays, baby showers, Griha Pravesh, shop openings, anniversaries and Diwali.'),
     ('Can you design something that is not here?','Yes. Fill in the "Made only for you" form on this page. Choose a website, video, PDF, GIF, clickable card or 3D envelope, tell us the colours and the feeling you want, and we send you a price.')]
    ask=lambda qs:''.join(f'<details><summary>{E(q)}</summary><p>{E(x)}</p></details>' for q,x in qs)
    qld=lambda qs:{'@context':'https://schema.org','@type':'FAQPage','mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':x}} for q,x in qs]}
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
    <section class="band"><h2>From the blog</h2><ul class="posts">{''.join(pcard(x) for x in posts[:3])}</ul><p class="row"><a class="btn ghost" href="blog/index.html">Read all {len(posts)} guides</a></p></section>
    <section class="band"><h2>How it works</h2><ol class="steps">{''.join(f'<li><h3>{t}</h3><p>{x}</p></li>' for t,x in steps)}</ol></section>
    <section class="band faq" id="faq"><h2>Questions people ask</h2>{ask(faqs)}<p class="row"><a class="btn" href="contact.html">Ask something else</a></p></section>
    <script type="application/json" id="ringData">{ring}</script>''','\n<script type="module" src="js/ring.js"></script>',ld(biz)+ld(qld(faqs)))
    # invitations
    inv=[n for n in ['invite-1','invite-2','invite-3','invite-5','caricature-1','caricature-2'] if have(n)]
    wed=works['weddings']
    tile=lambda k,n,d:f'<li><a href="invite.html?theme={k}" target="_blank"><img src="img/invites/{k}.jpg" alt="{n} invitation theme" width="390" height="780" loading="lazy"><b>{n}</b></a><p>{d}. <a class="try" href="make-invite.html?theme={k}">Try your names</a></p>{order(n+" invitation","invitations")}</li>'
    page('invitations.html','Wedding invitation websites, 3D cards and haldi, mehendi themes | F9Art','Ready invitation websites, 3D envelopes as video, GIF or PDF, and invitations designed only for you. For weddings, haldi, mehendi, sangeet, birthdays, Griha Pravesh and shop openings.',
    f'''<section class="band"><h1>An invitation your guests will open twice</h1><p>There are three ways to get yours. Pick a ready design, make a 3D envelope, or tell me your idea and I'll build it for you.</p>
    <ul class="ways3"><li><a href="invitations.html#websites"><img src="img/invites/resham.jpg" alt="" width="390" height="780" loading="lazy"><b>Ready website themes</b></a><p>{sum(len(ts) for g,_,ts in INVITES if g!='3D envelopes')} designs. Add your names and dates, pay, and send the link the same day.</p></li>
    <li><a href="invitations.html#envelopes"><img src="img/invites/lifafa.jpg" alt="" width="390" height="780" loading="lazy"><b>3D envelopes</b></a><p>An envelope that opens on screen. You get it as a video, GIF, PDF and a link guests can tap.</p></li>
    <li><a href="invitations.html#custom"><img src="media/thumbs/1njp82UnxrtINlC8wCAUbuDWugYjAHVZS.jpg" alt="" width="640" height="1138" loading="lazy"><b>Made only for you</b></a><p>Your story, your cartoon, your colours. As a website, video, PDF, GIF, clickable card or 3D envelope.</p></li></ul></section>
    <section class="band" id="websites"><h2>Ready website themes</h2><p>One link for everyone. It greets each guest by name, opens with a scene made for the occasion, then shows the events, the map and a way to reply. Tap any theme to try it.</p>
    {''.join(f'<h3 class="group">{g}</h3><ul class="themes-list">'+''.join(tile(*t) for t in ts)+'</ul>' for g,_,ts in INVITES if g!='3D envelopes')}</section>
    <section class="maker" id="envelopes"><div class="maker__view"><canvas id="invite" aria-label="3D envelope preview. Tap to open the envelope, drag to turn it."></canvas><div class="wm" aria-hidden="true">{'<span>Preview by F9Art</span>'*9}</div><button class="btn" id="openBtn">Open the envelope</button></div>
    <form class="maker__form" id="inviteForm" onsubmit="return false"><h2>Make your 3D envelope</h2><p>Choose the occasion, change the words and watch it open. When you like it, order it.</p>
    <label>Occasion<select name="kind"><option value="wedding">Wedding</option><option value="engagement">Engagement</option><option value="anniversary">Anniversary</option><option value="birthday">Birthday</option><option value="baby">Baby or naming day</option><option value="home">New home</option><option value="opening">Shop or office opening</option><option value="festival">Diwali</option></select></label>
    <fieldset><legend>Style</legend><div class="themes">{''.join(f'<label><input type="radio" name="theme" value="{k}"{" checked" if k=="royal" else ""}><span>{n}</span></label>' for k,n in [('royal','Royal Rajwada'),('marigold','Marigold mandap'),('midnight','Midnight stars'),('ivory','Ivory garden'),('blush','Blush hearts'),('balloon','Balloon party'),('cloud','Sleepy moon'),('home','Toran at the door'),('opening','Grand opening'),('diwali','Diya night')])}</div></fieldset>
    <label>Name<input name="one" value="Meera" maxlength="24"></label><label>Second name (optional)<input name="two" value="Aarav" maxlength="24"></label><label>Date and time<input name="date" type="datetime-local" value="2027-02-12T19:00"></label><label>Venue<input name="venue" value="Jaipur" maxlength="30"></label>
    <div class="gets"><h3>What you get <span data-price="pop"></span></h3><ul><li><b>MP4 video</b> for WhatsApp status and reels</li><li><b>GIF</b> that plays inside a chat</li><li><b>PDF card</b> with buttons guests can tap</li><li><b>Interactive link</b> guests can open and turn in 3D</li></ul><p>All four unlock together once your payment is confirmed.</p></div>
    <p class="row"><button type="button" class="btn" id="orderEnv">Order this envelope</button><a class="btn wa" id="order" target="_blank" rel="noopener">Ask on WhatsApp</a></p><p role="status" id="videoSay"></p></form></section>
    <section class="custom" id="custom"><div><h2>Made only for you</h2><p>Nothing here quite right? Tell me what you have in mind and I'll design it from the start. It could be how you met, your pet as the ring bearer, or the haveli where it's all happening.</p><p>You get a price and a date within 24 hours. I start only after you say yes.</p></div>
    <form class="send" data-custom><fieldset><legend>What should I make?</legend><div class="picks">{''.join(f'<label><input type="checkbox" name="type" value="{x}"><span>{x}</span></label>' for x in ['Website','Video','PDF','GIF','Clickable card','3D envelope','Not sure yet'])}</div></fieldset>
    <div class="two"><label>Occasion<select name="Occasion"><option>Wedding</option><option>Engagement or Roka</option><option>Haldi, Mehendi or Sangeet</option><option>Reception</option><option>Save the date</option><option>Anniversary</option><option>Birthday</option><option>Baby shower or naming day</option><option>Griha Pravesh</option><option>Shop or office opening</option><option>Festival</option><option>Something else</option></select></label><label>Names on the invitation<input name="Names" maxlength="120" placeholder="Meera and Aarav"></label>
    <label>Date of the event<input name="when" type="date"></label><label>City or venue<input name="Venue" maxlength="120"></label><label>Language<input name="Language" maxlength="60" placeholder="English, Hindi, Marwadi…"></label><label>Budget<select name="Budget"><option>Not decided</option><option>Under ₹2,000</option><option>₹2,000 to ₹5,000</option><option>₹5,000 to ₹15,000</option><option>Above ₹15,000</option></select></label></div>
    <label>Your idea<textarea name="details" rows="4" required maxlength="2500" placeholder="Colours, functions to include, a song, a story, a cartoon of the two of you"></textarea></label><label>Links to anything you like (optional)<input name="Links" maxlength="400" placeholder="Instagram reel, Pinterest or Drive link"></label>
    <div class="two"><label>Your name<input name="name" autocomplete="name" required maxlength="80"></label><label>Mobile number or email<input name="contact" required maxlength="200"></label></div>{SEND}</form></section>
    <section class="band"><h2>How a ready design works</h2><ol class="steps"><li><h3>Try it with your names</h3><p>Open a theme, type your details and see your invitation at once. Trying is free.</p></li><li><h3>Save it to your account</h3><p>Come back and edit it whenever you like. Only you can see the draft.</p></li><li><h3>Pay to unlock</h3><p>The preview text goes away. You get the link, and for envelopes the downloads too.</p></li><li><h3>Send it to every guest</h3><p>Paste your guest list and get a WhatsApp message with each name.</p></li></ol></section>
    <section class="band"><h2>Invitation videos I have made</h2><ul class="grid" data-cat="weddings">{''.join(card(x) for x in wed)}</ul></section>
    <section class="band faq" id="faq"><h2>Questions about invitations</h2>{ask(ifaqs)}</section>''','\n<script type="module" src="js/invite.js"></script>',ld(qld(ifaqs)))
    page('contact.html','Contact Mohit Sharma | F9Art Jaipur','Send your project details to F9Art on WhatsApp or email.',
    f'''<section class="contact"><div><h1>Tell me about your project</h1><p>A few lines are enough. I read every message myself and reply with a price and a date within 24 hours.</p>
    <p><a href="tel:+{WA}">+91 96106 00538</a><br><a href="mailto:{MAIL}">{MAIL}</a><br>Jaipur, Rajasthan 302019</p></div>
    <form class="send" id="contactForm"><label>Your name<input name="name" required></label><label>Your mobile number or email<input name="contact" required></label><label>What do you need?<select name="service">{opts}</select></label>
    <label>When do you need it?<input name="when" placeholder="For example, 10 January"></label><label>Details<textarea name="details" rows="5" required maxlength="3000"></textarea></label>
    {SEND}</form></section>''')
    tools=['Premiere Pro','After Effects','DaVinci Resolve','Photoshop','Illustrator','Adobe Animate']
    page('about.html','About Mohit Sharma, video editor in Jaipur | F9Art','Mohit Sharma is a video editor, motion graphics and VFX artist in Jaipur with 6+ years of experience.',
    f'''<section class="hero-cat"><div><h1>Hi, I'm Mohit</h1><p>I'm a video editor, motion graphics and VFX artist from Jaipur. For more than six years I've edited for brands, events, sport and weddings.</p><p>My work covers 2D and 3D animation, compositing, day-to-night shots and colour grading.</p><a class="btn" href="contact.html">Contact me</a></div><div class="stack">{loops(ABOUT)}</div></section>
    <section class="band"><h2>Where I've worked</h2><ul class="career"><li><b>Now</b><span>Apex Hospitals, corporate office</span></li><li><b>2023</b><span>37th National Games, Goa: senior video editor and motion graphics artist for 25 days</span></li><li><b>2023</b><span>Rajasthan Gramin Olympic Khel</span></li><li><b>2021 to 2023</b><span>Envelop: video editor and animation artist</span></li><li><b>2018 to 2020</b><span>Sharp Shooter Films: video editor and animation artist</span></li></ul></section>
    <section class="band"><h2>Tools I use every day</h2><ul class="chips left">{''.join(f'<li><span>{t}</span></li>' for t in tools)}</ul></section>''')
    page('privacy.html','Privacy | F9Art','What F9Art keeps when you send an enquiry, open an account or reply to an invitation.',
    f'''<section class="band prose"><h1>Privacy</h1><p>This page explains what we keep and why.</p><h2>Enquiries</h2><p>When you send an enquiry we keep your name, your contact, your message and the date, so we can reply. If you give an email address we send one thank-you email to it. If you choose WhatsApp, your message goes through WhatsApp as well.</p><h2>Client accounts</h2><p>We keep your name, email or mobile number, your projects, notes and payment records. Passwords are stored in a form we can't read. If you sign in with Google, we receive your name and email from Google. Login codes and order emails are sent through our Gmail account.</p><h2>Payments</h2><p>Card payments are handled by Razorpay. We never see or store your card number.</p><h2>Invitations</h2><p>Guest replies are shown to the host and to F9Art. An invitation made as a link holds its details in the link itself, so anyone with the link can read them.</p><h2>What your browser remembers</h2><p>The site remembers in your own browser that you have seen the enquiry form, so it doesn't open again and again. Nothing is shared with advertisers.</p><h2>Videos</h2><p>Portfolio videos play from Google Drive, which may set its own cookies.</p><h2>Asking us to delete your details</h2><p>Write to <a href="mailto:{MAIL}">{MAIL}</a> and we'll remove them, except payment records we have to keep by law.</p></section>''')
    page('404.html','Page not found | F9Art','This page has moved.','<section class="band"><h1>This page isn\'t here</h1><p>It may have moved. Start again from the home page.</p><p class="row"><a class="btn" href="/index.html">Go to the home page</a><a class="btn ghost" href="/invitations.html">See invitations</a></p></section>')
    if not portal:  # the server hands out the same blog files
        (OUT/'blog').mkdir(exist_ok=True); who={'@type':'Person','name':'Mohit Sharma','url':BASE+'about.html','sameAs':biz['sameAs']}
        day=lambda d:f"{int(d[8:])} {['January','February','March','April','May','June','July','August','September','October','November','December'][int(d[5:7])-1]} {d[:4]}"
        top=posts[0]; kinds=['Weddings','Wording','Editing tips','For business']
        page('blog/index.html','Wedding invitation ideas, wording and video editing guides | F9Art blog','Invitation wording in English and Hindi, wedding invitation ideas, reel editing tips and pricing guides from Mohit Sharma, video editor in Jaipur.',
        f'''<section class="band bloghead"><h1>Guides for weddings, invitations and video</h1><p>Messages you can copy, ideas you can use and honest answers about editing.</p></section>
    <section class="leadpost"><a href="blog/{top['slug']}.html"><img src="img/blog/{top['slug']}.jpg" alt="" width="1280" height="720"></a><div><h2><a href="blog/{top['slug']}.html">{E(top['title'])}</a></h2><p>{E(top['desc'])}</p><p class="row"><a class="btn" href="blog/{top['slug']}.html">Read the guide</a></p></div></section>
    {''.join(f'<section class="band"><h2>{k}</h2><ul class="posts">'+''.join(pcard(p) for p in posts if p['cat']==k and p is not top)+'</ul></section>' for k in kinds)}''','',ld({'@context':'https://schema.org','@type':'Blog','name':'F9Art blog','url':BASE+'blog/','author':who,'blogPost':[{'@type':'BlogPosting','headline':p['title'],'url':f"{BASE}blog/{p['slug']}.html",'datePublished':p['date']} for p in posts]}),f"img/blog/{top['slug']}.jpg")
        for p in posts:
            file=f"blog/{p['slug']}.html"; toc=[]
            def mark(m):
                k=re.sub('[^a-z0-9]+','-',re.sub('<[^>]+>','',m[1]).lower()).strip('-') or f'part-{len(toc)}'; toc.append((k,m[1])); return f'<h2 id="{k}">{m[1]}</h2>'
            text=re.sub('<h2>(.*?)</h2>',mark,p['text']); near=sorted((x for x in posts if x is not p),key=lambda x:x['cat']!=p['cat'])[:3]
            inv=p['cat'] in ('Weddings','Wording')
            cta=f'<aside class="cta"><h2>{"Make yours in a few minutes" if inv else "Have a video to edit?"}</h2><p>{"Open any theme, type your names and see it on your phone. Trying is free." if inv else "Send a few lines about it. You get a price and a date within 24 hours."}</p>'+('<p class="row"><a class="btn" href="invitations.html">See the themes</a></p>' if inv else order('a video edit','other'))+'</aside>'
            page(file,p['title']+' | F9Art',p['desc'],
            f'''<article class="article"><header><p class="crumbs"><a href="blog/index.html">Blog</a> / {p['cat']}</p><h1>{E(p['title'])}</h1><p>By <a href="about.html">Mohit Sharma</a>, video editor in Jaipur. <time datetime="{p['date']}">{day(p['date'])}</time>, {p['min']} min read</p></header>
    <img class="hero" src="img/blog/{p['slug']}.jpg" alt="{E(p['thumb'])}" width="1280" height="720">
    <div class="article__in"><nav aria-label="On this page"><b>On this page</b><ul>{''.join(f'<li><a href="{file}#{k}">{t}</a></li>' for k,t in toc)}</ul></nav><div class="text">{text}{cta}</div></div></article>
    <section class="band"><h2>Read next</h2><ul class="posts">{''.join(pcard(x) for x in near)}</ul></section>''','',ld({'@context':'https://schema.org','@graph':[{'@type':'BlogPosting','headline':p['title'],'description':p['desc'],'datePublished':p['date'],'dateModified':p['date'],'image':f"{BASE}img/blog/{p['slug']}.jpg",'author':who,'publisher':{'@type':'Organization','name':'F9Art','logo':{'@type':'ImageObject','url':BASE+'img/logo.png'}},'mainEntityOfPage':BASE+file},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Home','item':BASE},{'@type':'ListItem','position':2,'name':'Blog','item':BASE+'blog/'},{'@type':'ListItem','position':3,'name':p['title'],'item':BASE+file}]}]}),f"img/blog/{p['slug']}.jpg",'article')
    urls=['']+[f'{s}.html' for s,*_ in CATS]+['invitations.html','about.html','contact.html','privacy.html','blog/']+['blog/'+f for f in sorted(os.listdir(SRC/'blog')) if f!='index.html']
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
