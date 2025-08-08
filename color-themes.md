# Barevná schémata pro Backpacker Portal

## Aktuální nastavení (Modrá)
```css
--color-primary: 59 130 246; /* Blue-500 */
--color-primary-hover: 37 99 235; /* Blue-600 */
--color-accent: 34 197 94; /* Green-500 */
```

## Alternativní barevná schémata

### 1. 🌊 Ocean Blue (Oceánová modrá)
```css
--color-primary: 6 182 212; /* Cyan-500 */
--color-primary-hover: 8 145 178; /* Cyan-600 */
--color-accent: 249 115 22; /* Orange-500 */
```

### 2. 🌿 Nature Green (Přírodní zelená)
```css
--color-primary: 34 197 94; /* Green-500 */
--color-primary-hover: 22 163 74; /* Green-600 */
--color-accent: 168 85 247; /* Purple-500 */
```

### 3. 🔥 Sunset Orange (Západ slunce)
```css
--color-primary: 249 115 22; /* Orange-500 */
--color-primary-hover: 234 88 12; /* Orange-600 */
--color-accent: 14 165 233; /* Sky-500 */
```

### 4. 💜 Purple Vibes (Fialové vibrace)
```css
--color-primary: 168 85 247; /* Purple-500 */
--color-primary-hover: 147 51 234; /* Purple-600 */
--color-accent: 34 197 94; /* Green-500 */
```

### 5. 🌸 Rose Pink (Růžová)
```css
--color-primary: 244 63 94; /* Rose-500 */
--color-primary-hover: 225 29 72; /* Rose-600 */
--color-accent: 6 182 212; /* Cyan-500 */
```

### 6. ⚫ Dark Mode Ready (Tmavý režim)
```css
--color-primary: 99 102 241; /* Indigo-500 */
--color-primary-hover: 79 70 229; /* Indigo-600 */
--color-accent: 245 158 11; /* Amber-500 */
--color-background: 15 23 42; /* Slate-900 */
--color-surface: 30 41 59; /* Slate-800 */
--color-text-primary: 248 250 252; /* Slate-50 */
--color-text-secondary: 148 163 184; /* Slate-400 */
```

## Jak změnit barvy

### Rychlá změna
Stačí upravit CSS proměnné v `src/index.css`:

```css
:root {
  /* Změň tyto hodnoty */
  --color-primary: 168 85 247; /* Purple-500 */
  --color-primary-hover: 147 51 234; /* Purple-600 */
  --color-accent: 34 197 94; /* Green-500 */
}
```

### Kompletní přizpůsobení
Uprav `tailwind.config.js` pro detailní kontrolu nad všemi odstíny:

```javascript
colors: {
  primary: {
    50: '#f5f3ff',
    100: '#ede9fe',
    200: '#ddd6fe',
    300: '#c4b5fd',
    400: '#a78bfa',
    500: '#8b5cf6', // hlavní barva
    600: '#7c3aed',
    700: '#6d28d9',
    800: '#5b21b6',
    900: '#4c1d95',
  },
}
```

## Doporučení pro travel/backpacker téma

Pro cestovatelskou aplikaci doporučuji:
- **Primary**: Oceánová modrá nebo přírodní zelená
- **Accent**: Teplá oranžová nebo žlutá (evokuje slunce, dobrodružství)
- **Background**: Světlé, čisté tóny

Nejlepší kombinace pro backpacker portal:
🌊 **Ocean Blue** + 🔥 **Sunset Orange** = Perfect travel vibes!