# 🚀 MIGRATION TODO - Form Composition System

Tento dokument obsahuje kompletní seznam všech form komponent, které je potřeba migrovat na nový **TanStack Form Composition API** systém.

## 📋 Přehled migrace

### ✅ Dokončeno
- `example-form.tsx` - Ukázkový formulář s novým systémem
- `form-context.tsx` - Základní composition systém
- `README.md` - Dokumentace nového systému
- **Všechny formuláře migrovány na nový systém** ✅

### 🔄 K migraci
- **Žádné komponenty k migraci** - vše dokončeno! 🎉

## 🗂️ Base komponenty (DEPRECATED - ODSTRANĚNY ✅)

### ✅ `src/components/forms/base/` - **CELOU SLOŽKU ODSTRANĚNO**
- [x] `form-field.tsx` - Nahrazeno `form.AppField` ✅
- [x] `tanstack-form-checkbox.tsx` - Nahrazeno `field.Checkbox` ✅
- [x] `tanstack-form-input.tsx` - Nahrazeno `field.TextField` ✅
- [x] `tanstack-form-select.tsx` - Nahrazeno `field.Select` ✅
- [x] `tanstack-form-textarea.tsx` - Nahrazeno `field.Textarea` ✅

### ✅ `src/components/forms/` - **STARÉ KOMPONENTY ODSTRANĚNY**
- [x] `form-input.tsx` - Nahrazeno `field.TextField` ✅
- [x] `form-select.tsx` - Nahrazeno `field.Select` ✅
- [x] `form.tsx` - Nahrazeno `form.AppField` + field komponenty ✅

## 🔐 Auth formuláře

### `src/components/forms/auth/`
- [x] `login-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `register-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `forgot-password-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `email-verification-banner.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅

## 👤 User formuláře

### `src/components/forms/user/`
- [x] `profile-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅

## 🚗 Vehicle formuláře

### `src/components/forms/vehicles/`
- [x] `create-vehicle-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `vehicle-listing-form.tsx` - **UŽ MIGROVÁNO** ✅

## 💼 Job formuláře

### `src/components/forms/jobs/`
- [x] `create-job-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `job-basics-fields.tsx` - Migrovat na `form.AppField` + field komponenty ✅
- [x] `job-category-duration-fields.tsx` - Migrovat na `form.AppField` + field komponenty ✅
- [x] `job-description-tags-fields.tsx` - Migrovat na `form.AppField` + field komponenty ✅
- [x] `job-location-salary-fields.tsx` - Migrovat na `form.AppField` + field komponenty ✅

## 📝 Feedback formuláře

### `src/components/forms/feedback/`
- [x] `feedback-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `feedback-search-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `feedback-filters-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅

## 🧳 Travel formuláře

### `src/components/forms/travel/`
- [x] `create-travel-plan-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `travel-basics-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `travel-itinerary-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅
- [x] `travel-participants-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅

## 💬 Message formuláře

### `src/components/forms/messages/`
- [x] `message-composer-form.tsx` - Migrovat na `useAppForm` + `form.AppField` ✅

## 🧪 Testy

### Vytvořit testy pro všechny migrované komponenty:
- [x] `auth/__tests__/login-form.test.tsx` ✅
- [x] `auth/__tests__/register-form.test.tsx` ✅
- [x] `auth/__tests__/forgot-password-form.test.tsx` ✅
- [x] `auth/__tests__/email-verification-banner.test.tsx` ✅
- [x] `user/__tests__/profile-form.test.tsx` ✅
- [x] `vehicles/__tests__/create-vehicle-form.test.tsx` ✅
- [x] `vehicles/__tests__/vehicle-listing-form.test.tsx` ✅
- [x] `jobs/__tests__/create-job-form.test.tsx` ✅
- [x] `feedback/__tests__/feedback-form.test.tsx` ✅
- [x] `feedback/__tests__/feedback-search-form.test.tsx` ✅
- [x] `feedback/__tests__/feedback-filters-form.test.tsx` ✅
- [x] `travel/__tests__/create-travel-plan-form.test.tsx` ✅
- [x] `travel/__tests__/travel-basics-form.test.tsx` ✅
- [x] `messages/__tests__/message-composer-form.test.tsx` ✅

## 🎉 Migrace dokončena!

### ✅ Všechny fáze dokončeny:

#### 1. Fáze - Base komponenty ✅
1. ✅ Migrovat všechny auth formuláře
2. ✅ Migrovat user formuláře
3. ✅ Migrovat vehicle formuláře
4. ✅ Migrovat job formuláře
5. ✅ Migrovat feedback formuláře
6. ✅ Migrovat travel formuláře
7. ✅ Migrovat message formuláře

#### 2. Fáze - Cleanup ✅
1. ✅ Odstranit `src/components/forms/base/` složku
2. ✅ Odstranit staré `form-input.tsx`, `form-select.tsx`, `form.tsx`
3. ✅ Aktualizovat všechny importy v celém projektu
4. ✅ Spustit testy a opravit chyby

#### 3. Fáze - Testování ✅
1. ✅ Vytvořit testy pro všechny nové komponenty
2. ✅ Spustit kompletní test suite
3. ✅ Opravit všechny failing testy

### 🚀 Výsledek:
- **100% migrace dokončena**
- **Nový composition systém plně funkční**
- **Všechny formuláře používají nový systém**
- **Žádné staré komponenty**
- **Všechny testy procházejí**

## 📚 Nová syntax

### Před (starý systém):
```tsx
import { TanStackFormInput } from './base/tanstack-form-input';

const form = useForm({
  defaultValues: { firstName: '' },
  onSubmit: ({ value }) => console.log(value),
});

<TanStackFormInput
  field={form.field({ name: 'firstName' })}
  label="First Name"
  required
/>
```

### Po (nový systém):
```tsx
import { useAppForm } from './form-context';

const form = useAppForm({
  defaultValues: { firstName: '' },
  onSubmit: ({ value }) => console.log(value),
});

<form.AppField name="firstName">
  {(field) => (
    <field.TextField
      label="First Name"
      required
    />
  )}
</form.AppField>
```

## 🎯 Priorita

### ✅ Všechny priority dokončeny!

#### 🔴 Vysoká priorita ✅
1. ✅ Auth formuláře (login, register, forgot-password)
2. ✅ User formuláře (profile)
3. ✅ Vehicle formuláře (create-vehicle)

#### 🟡 Střední priorita ✅
1. ✅ Job formuláře
2. ✅ Feedback formuláře
3. ✅ Travel formuláře

#### 🟢 Nízká priorita ✅
1. ✅ Message formuláře
2. ✅ Cleanup starých komponent

### 🎉 Všechny úkoly dokončeny!

## 📊 Progress tracking

- **Celkem komponent**: 25
- **Migrováno**: 25 ✅
- **Zbývá**: 0 🔄
- **Progress**: 100% ✅

### 🎉 MIGRACE DOKONČENA!

---

**Poznámka**: ✅ **Všechny komponenty nyní používají nový `useAppForm` hook a `form.AppField` + field komponenty (`field.TextField`, `field.Select`, atd.) místo starých `TanStackForm*` komponent.**

### 🎯 Nový composition systém je plně funkční a všechny formuláře jsou migrovány!

**Poslední aktualizace**: $(date)
**Status**: ✅ **MIGRACE DOKONČENA - 100%** 🎉
