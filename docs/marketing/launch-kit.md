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
| `cover-cs.png`, `cover-en.png` | Úvodní fotka stránky na Facebooku |
| `public/icons/icon-512.png` | Profilový obrázek |
| `public/brand/*.svg` | Logo bez pozadí: barevné, pro tmavý podklad, černé a bílé |

Obrázek nahrajte k příspěvku a odkaz dejte do textu. Úřední lhůty na
`car-guide-en.png` jsou z 25. prosince 2026, za pár měsíců je znovu ověřte.
Když se web nebo texty změní, spusťte `node scripts/marketing/render-images.mjs`.
Vytvoří znovu i `public/images/og-card.png`, náhled odkazu na sociálních sítích.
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

## Odkazy, podle kterých poznáte, co funguje

`https://www.backpackerportal.com/?utm_source=<kde>&utm_medium=social&utm_campaign=start`

Místo `<kde>` napište jedno slovo bez diakritiky, třeba `fb-wh-cz`. V Google
Analytics pak zdroj najdete v přehledu Akvizice. Odkazujte rovnou na stránku, o
které píšete, například `/me/listings/create` nebo `/marketplace/jobs`.

## Pořadí

1. Nastavte zálohy (`/admin/setup`), ať o data prvních lidí nepřijdete.
2. Vložte vlastní skutečné věci na prodej, pokud nějaké máte.
3. Oslovte jednotlivě prodejce, dokud nebude na tržišti aspoň deset inzerátů.
4. Potom napište do první skupiny. Do další až za týden, podle ohlasů.
