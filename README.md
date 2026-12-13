# haripandya.com

**Live:** https://pandyaherry11.github.io/haripandya/ (GitHub Pages)

## Site root — All Apps launcher

The site root (`index.html`) hosts the **HariPandya All Apps** launcher. The cards
come from `apps-data.js` — add or remove one line there to update both `index.html`
and `apps.html`. The launcher includes live search, category filters, a light/dark
theme toggle, keyboard shortcut (`/`) and a responsive app-library layout.

Current apps:

- `dictionary.html` — Hari Dictionary (30 languages, IPA, voice, Wiktionary fallback)
- `hari-dictionary.html` — standalone single-file dictionary build
- `App.html` — HariPandya app (macOS / iOS / Choose File / All Apps)
- `fastshare/index.html` — FastShare PWA
- `shabd-rush/index.html` — Shabd Rush word game
- `share.html` — share links and tools
- `facefit.html` — FaceFit macOS face replacement app page
- `faceswap.html` — FaceSwap Studio (secure local HTTPS, Android/iPhone install)
- `home.html` — original Hari Pandya portfolio

FaceSwap HTTPS uses `assets/faceswap-local-ca.crt` (PEM),
`assets/faceswap-local-ca.cer` (DER, best for iPhone) and
`assets/faceswap-local-ca.mobileconfig` (alternate profile). They contain only
the public local CA certificate — never the private key. Copy them again from
`~/FaceSwapStudio/.faceswap-tls/` if that CA is ever regenerated.

Instagram: [@hari_pandya](https://instagram.com/hari_pandya)

## Original portfolio

The original Hari Pandya portfolio is preserved at **`home.html`**, along with its
`style.css`, `script.js` and `assets/`. Nothing was deleted.

> Note: `haripandya.com` domain abhi kharida nahi gaya hai, isliye dead domain
> redirect hatane ke liye `CNAME` file remove ki gayi hai. GitHub Pages URL ab
> direct khulta hai. Domain lene ke baad `home.html` ke OG tags, `robots.txt`
> aur `sitemap.xml` me URL badalna hoga, aur Pages settings me custom domain
> dobara add karna hoga.

## Files

```
index.html            → All Apps launcher (site root)
apps.html             → All Apps launcher (alternate URL)
apps-data.js          → app card list (single source of truth)
launcher.css          → launcher design system (themes, cards, responsive layout)
launcher.js           → launcher rendering, search, filters, theme + shortcuts
dictionary.html       → Hari Dictionary app
home.html             → original portfolio page
styles.css            → dictionary design, light/dark theme
app.js                → dictionary search, voice, history, translations
hari-dictionary.html  → single-file dictionary build
share.html            → URL + QR share page (application form me paste karne ke liye)
style.css             → original portfolio design
script.js             → original portfolio interactions
```

## Local pe kaise chalao

Option 1 — file ko browser me kholo:

```bash
open index.html      # All Apps launcher
open dictionary.html # Hari Dictionary
open home.html       # original portfolio
```

Option 2 — local server (better, kyunki fonts aur paths sahi load hote hain):

```bash
python3 -m http.server 8000
# phir kholo: http://localhost:8000
```

## Kya-kya edit karna hai

| Kya badalna hai | Kahan |
| --- | --- |
| Apps list (cards) | `apps-data.js` |
| Dictionary app | `dictionary.html`, `styles.css`, `app.js` |
| Naam, intro, tagline | `home.html` → hero section |
| About text aur skills | `home.html` → `#about` |
| Services | `home.html` → `#services` |
| Application form | `home.html` → `#apply` (service dropdown options bhi wahin) |
| Email address | `home.html` + `script.js` (`pandyaherry11@gmail.com` ko replace karo) |
| Social links | `home.html` → `.socials` me `href` |
| Profile photo | `assets/hari-pandya.jpg` (replace karo, same naam rakho) |
| Bhajan video | `assets/video/hanuman-chalisa.mp4` + poster `assets/video/hanuman-poster.jpg` |
| Colors | `style.css` → `:root` me `--accent`, `--accent-2`, `--accent-3` |
| Default theme | `script.js` → `initialTheme` (`"dark"` ya `"light"`) |

Tip: email ko ek hi jagah rakhna ho to `pandyaherry11@gmail.com` ko dhoondh ke
sab jagah apna address daal do (HTML me 2 jagah, JS me 1 jagah).

## haripandya.com live kaise kare (free)

### Netlify (sabse aasan)
1. [netlify.com](https://netlify.com) pe account banao.
2. `Default Project` folder ko Netlify ke "Deploy" area me **drag & drop** karo.
3. Site live ho jayegi (jaise `hari-pandya.netlify.app`).
4. **Domain settings → Add custom domain** → `haripandya.com` daalo.
5. Netlify jo nameservers de, woh domain registrar (GoDaddy / Namecheap) me
   daal do. DNS propagate hone me 10 min – 24 hours lag sakte hain.

### Vercel
1. [vercel.com](https://vercel.com) pe account banao.
2. Project import karo (GitHub repo se ya folder upload karke).
3. **Settings → Domains** me `haripandya.com` add karo aur DNS records follow karo.

### GitHub Pages
```bash
git add .
git commit -m "Add portfolio site"
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```
Phir repo → Settings → Pages → source `main` / root select karo.
Custom domain abhi mat add karo — domain pehle kharidna hoga. Jab domain aa jaye,
tab `CNAME` file banao jisme sirf `haripandya.com` likha ho, aur registrar me
GitHub ke A records / CNAME set karo.

## Note

- Dono forms FormSubmit se seedha `pandyaherry11@gmail.com` par jaate hain. Agar
  online send fail ho jaye to email app fallback khulta hai. Endpoint `script.js`
  me `FORM_ENDPOINT` par hai.
- Site fully responsive hai, light/dark theme support karti hai, aur
  `prefers-reduced-motion` respect karti hai.
