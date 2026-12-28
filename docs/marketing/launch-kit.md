# Texty k oslovení prvních lidí

Všechno níže je pravda k prosinci 2026: portál je zdarma, tržiště je nové a
skoro prázdné. Neuvádějte počty uživatelů ani příběhy, které se nestaly.
Než text zveřejníte, doplňte údaje v hranatých závorkách a upravte ho, aby zněl
jako vy. Ve skupinách si nejdřív přečtěte pravidla a zeptejte se správce, jestli
smíte dát odkaz.

Začněte v jedné skupině a u jedné země. Deset lidí, kteří hledají totéž na
stejném místě, pomůže víc než sto lidí z celého světa.

## Obrázky

Leží ve složce `docs/marketing/images`. Příspěvky mají 1080 × 1350 bodů, což se
hodí na Facebook i Instagram.

| Soubor | K čemu |
| --- | --- |
| `intro-cs.png`, `intro-en.png` | Představení portálu ve skupině |
| `sell-cs.png`, `sell-en.png` | Výzva k prodeji auta a vybavení |
| `car-guide-en.png` | Pravidla prodeje auta v Austrálii |
| `write-*.png` | Výzva k napsání příběhu, článku nebo tipu |
| `jobs-*.png` | Sezónní práce |
| `scam-*.png` | Varování před falešnými nabídkami práce |
| `*-story.png` | Totéž na výšku 1080 × 1920 pro Stories a Reels |
| `cover-cs.png`, `cover-en.png` | Úvodní fotka stránky na Facebooku |
| `public/icons/icon-512.png` | Profilový obrázek |
| `public/brand/*.svg` | Logo bez pozadí: barevné, pro tmavý podklad, černé a bílé |

Obrázek nahrajte k příspěvku a odkaz dejte do textu. Úřední lhůty na
`car-guide-en.png` jsou z 25. prosince 2026, za pár měsíců je znovu ověřte.
Když se web nebo texty změní, spusťte `node scripts/marketing/render-images.mjs`.
S parametrem `ads` vytvoří jen `write`, `jobs` a `scam`, ke kterým nepotřebuje
živý web. Bez něj vytvoří znovu i `public/images/og-card.png`, náhled odkazu na sociálních sítích.
Fotky jsou ze svetzamalo.cz, od provozovatele portálu.

## Česká skupina o working holiday

> Ahoj, dělám web pro lidi, kteří cestují a přivydělávají si. Jsou tam
> sezónní práce z několika zdrojů, průvodce k vízům s odkazy na úřední stránky
> a tržiště, kde si můžete prodat auto nebo vybavení. Je to zdarma.
>
> Tržiště je nové a skoro prázdné. Jestli se vracíte domů a prodáváte auto,
> stan nebo vařič, zkuste ho tam dát a napište mi, co vám při tom vadilo.
> [odkaz]

## Zpráva člověku, který právě prodává

Posílejte jednotlivě a jen tam, kde prodejce o zprávy stojí.

> Ahoj, viděl/a jsem, že prodáváš [věc]. Provozuju nové tržiště pro cestovatele,
> vložení je zdarma. Kdybys inzerát chtěl/a dát i tam, tady je formulář:
> [odkaz]. Kupujících tam zatím moc není, tak ho určitě nech i tady.

## Anglická skupina (Austrálie, Nový Zéland)

> Hi, I run a free website for people who work and travel. It has seasonal jobs
> collected from several sources, visa guides that link to the official pages,
> and a marketplace for cars and gear.
>
> The marketplace is new and nearly empty. If you are leaving soon and selling a
> car or camping gear, I would be glad if you tried it and told me what was
> annoying. [link]

## Kdo prodává auto v Austrálii

> I wrote up the rules for buying and selling a used car in NSW, Queensland and
> WA: who has to do what within 14 days, the Queensland safety certificate and
> the $2 PPSR check. Every number links to the state website.
> https://www.backpackerportal.com/guides/buying-a-car-in-australia

## Výzva k psaní

Zveřejněte ji, až budou na `/travel-logs` aspoň dva nebo tři skutečné texty.
Prázdná stránka nikoho k psaní nepřiměje. Obrázek `write-cs.png` nebo
`write-en.png`, odkaz `/travel-logs/create`.

> Vrátili jste se z working holiday? Co byste příště udělali jinak?
>
> Sbírám rady od lidí, kteří už sezónu odpracovali: jak hledali práci, co je
> stálo auto, na kterou farmu by znovu nešli a proč. Můžete napsat článek nebo jen
> pár řádků pod průvodce. Každý text si před zveřejněním přečtu.
> [odkaz]

> Back from a working holiday? What would you do differently?
>
> I am collecting advice from people who have done a season: how they found work,
> what the car really cost, what they wish they had known. A full article or two
> lines under a guide, in any language. I read everything before it goes online.
> [link]

Kdo píše o konkrétní farmě nebo firmě, má psát, co zažil. Obvinění bez podkladů
vraťte autorovi v `/admin/approvals`.

## Varování před podvody

Hodí se do skupin, kde se reklama nesmí: pomůže i tomu, kdo na odkaz neklikne.
Obrázek `scam-cs.png` nebo `scam-en.png`, odkaz `/guides/avoid-job-scams`.

> Hledáte práci v zahraničí? Za její získání nikomu neplaťte. Když po vás někdo
> chce peníze za sponzorství víza, školení nebo rezervaci místa, najděte si firmu v
> úředním rejstříku a zavolejte na číslo, které jste si našli sami.
>
> Pokud jste už zaplatili, volejte hned banku. Kontakty, kde podvod nahlásit v
> Austrálii, na Zélandu, v Kanadě, Británii, Irsku a Japonsku, jsou tady: [odkaz]

> Looking for work abroad? Do not pay anybody to get a job. If they ask for money
> for visa sponsorship, training or to hold your place, find the business in the official
> register and call a number you found yourself.
>
> Already paid? Call your bank first. Where to report it in Australia, New Zealand,
> Canada, the UK, Ireland and Japan: [link]

## Placená reklama na Facebooku a Instagramu

Reklama stojí peníze. Než ji spustíte, napište nejdřív zdarma do jedné skupiny:
uvidíte, který text lidi zajímá, a ten pak zaplaťte.

| | Práce | Prodej auta a vybavení | Psaní |
| --- | --- | --- | --- |
| Obrázek | `jobs-cs`, `jobs-cs-story` | `sell-cs` | `write-cs`, `write-cs-story` |
| Text | Sezónní práce z několika zdrojů na jednom místě. Vyberte zemi, nebo jen nabídky s ubytováním. Hledání je zdarma a bez registrace. | Vracíte se domů a auto zůstává? Prodejte ho dalšímu cestovateli. Vložení inzerátu je zdarma. | Co byste příští sezónu udělali jinak? Napište to lidem, kteří teprve jedou. |
| Nadpis | Sezónní práce v zahraničí | Prodejte auto před odletem | Napište radu ostatním |
| Tlačítko | Další informace | Další informace | Další informace |
| Odkaz | `/marketplace/jobs` | `/me/listings/create` | `/travel-logs/create` |

| | Jobs | Car and gear | Writing |
| --- | --- | --- | --- |
| Picture | `jobs-en`, `jobs-en-story` | `sell-en` | `write-en`, `write-en-story` |
| Text | Seasonal jobs from several sources in one place. Pick a country, or only jobs with accommodation. Free to search, no account needed. | Flying home and the car stays? Sell it to the next traveller. Adverts are free. | What would you do differently next season? Tell the people who are about to go. |
| Headline | Seasonal jobs abroad | Sell your car before you fly | Share your advice |

- Reklamu na práci označte při zakládání jako zvláštní kategorii Zaměstnání.
  Meta pak nedovolí zúžit věk a pohlaví. Ostatní reklamy tuto kategorii nemají,
  pokud nemluví o práci. Platná pravidla ukáže Správce reklam.
- Začněte jednou reklamou, jednou zemí a částkou, kterou můžete ztratit. Po týdnu
  porovnejte v Google Analytics, kolik lidí z reklamy něco udělalo, ne kolik jich
  kliklo.
- Na prodej auta cílte na místo, kde lidé cesty končí (Sydney, Cairns, Auckland,
  Christchurch), ne na Česko.
- Do reklam na web nevkládejte měřicí kód Facebooku. Web ho nemá, zásady ochrany
  osobních údajů s ním nepočítají a stačí odkaz s UTM.

## Odkazy, podle kterých poznáte, co funguje

`https://www.backpackerportal.com/?utm_source=<kde>&utm_medium=social&utm_campaign=start`

Místo `<kde>` napište jedno slovo bez diakritiky, třeba `fb-wh-cz`. V Google
Analytics pak zdroj najdete v přehledu Akvizice. Odkazujte rovnou na stránku, o
které píšete, například `/me/listings/create` nebo `/marketplace/jobs`.

## Pořadí

1. Nastavte zálohy (`/admin/setup`), ať o data prvních lidí nepřijdete.
2. Vložte vlastní skutečné věci na prodej, pokud nějaké máte.
3. Oslovte jednotlivě prodejce, dokud nebude na tržišti aspoň deset inzerátů.
4. Napište sami první dva nebo tři texty do `/travel-logs`, nebo o ně požádejte
   lidi, které znáte. Jen o tom, co se opravdu stalo.
5. Potom napište do první skupiny. Do další až za týden, podle ohlasů.
6. V týdnu po příspěvku choďte denně do `/admin/approvals`. Kdo čeká na schválení
   dlouho, podruhé nenapíše.
7. Placenou reklamu až nakonec, na text, který v některé skupině zabral.
