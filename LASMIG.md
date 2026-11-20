# Yttra Music – hemsida

En statisk hemsida (HTML/CSS/JS, ingen byggprocess) med en enkel adminpanel på `/admin`
där bandet själva uppdaterar spelningar, bilder och texter.

```
index.html          Själva sidan
css/style.css       Utseende (färger och typsnitt överst i filen)
js/main.js          Läser innehållet och bygger sidan
content/*.json      ALLT innehåll – det är dessa filer adminpanelen ändrar
images/uploads/     Bilder (platshållare nu, bandets egna bilder hamnar här)
admin/              Adminpanelen (Decap CMS)
tack.html           Visas efter att bokningsformuläret skickats
```

---

## Del 1 – Engångsinstallation (för dig, ca 30 min)

### 1. Lägg koden på GitHub
1. Skapa ett nytt repo på github.com, t.ex. `yttra-music`.
2. Ladda upp innehållet i den här mappen (filerna ska ligga i roten av repot).
3. Öppna `admin/config.yml` och ändra `repo: ANVANDARNAMN/yttra-music` till ert riktiga repo.

### 2. Publicera på Netlify (gratis)
1. Logga in på netlify.com → **Add new site → Import an existing project → GitHub** → välj repot.
2. Build command: *tomt*. Publish directory: `.` (det står redan i `netlify.toml`).
3. Klart – sidan får en adress som `yttra-music.netlify.app`.

### 3. Koppla inloggningen till adminpanelen
Adminpanelen loggar in med GitHub, via Netlify.
1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**
   - Homepage URL: `https://yttra-music.netlify.app`
   - Authorization callback URL: `https://api.netlify.com/auth/done`
   - Spara Client ID och skapa en Client secret.
2. Netlify → sajten → **Project configuration → Access & security → OAuth → Install provider → GitHub**,
   klistra in Client ID och secret.

### 4. Ge bandmedlemmarna tillgång
1. Båda skapar ett gratis konto på github.com (bara en gång, de behöver aldrig använda GitHub i övrigt).
2. Repot → **Settings → Collaborators → Add people** → bjud in dem. De måste acceptera inbjudan via mejl.

### 5. Bokningsförfrågningar till mejlen
Formuläret fungerar automatiskt på Netlify. För att få förfrågningarna mejlade:
Netlify → sajten → **Forms → Form notifications → Add notification → Email** → välj formuläret `bokning`.

### 6. Eget domännamn (när de har ett)
Köp t.ex. `yttramusic.se` (Loopia, One.com, Namecheap m.fl., ca 100–200 kr/år).
Netlify → **Domain management → Add a domain** och följ instruktionerna. HTTPS fixas automatiskt.
Uppdatera sedan Homepage URL i GitHub OAuth-appen.

---

## Del 2 – Så uppdaterar bandet sidan

Lathunden för bandet finns på sidan själv: **dinsida.se/hjalp** (filen `hjalp/index.html`).
Den visar rätt adress automatiskt och går att skriva ut. Skicka länken till bandet, eller skriv ut den och lämna över.

Adminpanelen (`admin/config.yml`) är förenklad för personer utan teknikvana:
- Det som ändras oftast ligger överst: Spelningar, Bilder, Om oss, Kontakt, Musik.
- Varje fält har en kort förklaring, och länkfält varnar om länken inte börjar med https://.
- Svenska texter som saknas i Decap fylls i av `admin/index.html` (t.ex. "Lägg till spelning").
- Uppdatera `site_url`/`display_url` i `admin/config.yml` när den riktiga adressen finns.

---

## Testa lokalt
```bash
npx serve .                 # sidan på http://localhost:3000
npx decap-server            # (i ett annat fönster) för att testa /admin lokalt utan inloggning
```
Sidan måste köras via en server (inte genom att dubbelklicka på index.html), eftersom innehållet läses från `content/`.

## Byta utseende
Färger och typsnitt finns överst i `css/style.css` (`--accent` är den orange färgen).
