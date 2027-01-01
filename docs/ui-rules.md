# UI rules

The site is built with Tailwind CSS 4 and shadcn/ui (new-york, on Radix), with
icons from lucide. Colours are in [design-system.md](design-system.md).
`tests/unit/ui-rules.test.ts` checks the rules marked with (T).

## Where a component comes from

1. Look into `src/components/ui`.
2. Not there: add it from shadcn with `npx shadcn@latest add <name>` and
   replace its colours, sizes and texts by ours. Keep the file name and API.
3. shadcn does not have it: put shadcn parts together in the folder of the
   feature, such as `src/components/messages`.
4. No other UI library. Something new in `src/components/ui` that shadcn does
   not have needs a reason in the pull request.

Outside `src/components/ui`:

- (T) No bare `<button>`, `<input>`, `<textarea>`, `<select>`. Use `Button`,
  `Input`, `Checkbox`, `Switch`, `RadioGroup`, `Textarea`, `NativeSelect`,
  `Select`.
- (T) No hand-made card, meaning a box with `rounded-*`, `border` and `bg-card`.
  Use `Card`.
- (T) No hand-made `role="dialog"`, `menu`, `tablist`, `listbox` or `switch`.
- (T) No import from `@radix-ui/*`.

## Which one

| Need | Component |
| --- | --- |
| One choice of up to 9 short answers in a form | `Choice`, or `field.Choice`: one tap each |
| Switching a view or a filter, up to 5 | `Segmented`; `Tabs` when a panel changes in place |
| One choice of more | `NativeSelect`: phones show their own picker |
| A choice with a search, icons or groups | `Command` in a `Popover` |
| On or off, takes effect at once | `Switch` |
| On or off, sent with a form | `Checkbox` |
| Actions behind one button | `DropdownMenu` |
| Something to know before going on | `Notice`: text under a line, without a box and an icon |
| A question before something is deleted | `ConfirmDialog` |
| A short form or detail | `Dialog`; on a phone `Sheet` from the bottom |
| Filters on a phone | `Sheet` |
| Result of an action | toast (`sonner`); a mistake in a field stays at the field |
| Waiting | `Skeleton` in the shape of the content; in a button `loading` |
| Photo of a person | `Avatar` |

A link looks like a button through `<Button asChild><Link …/></Button>`.

## What can be clicked

- A card that leads somewhere opens wherever it is clicked: `clickableCardClass`
  on the `Card`, `cardLinkClass` on the one link in its heading, both from
  `src/components/common/clickable-card.tsx`. Other controls in it have
  `relative z-10`. No second button that only opens the same page,
  except the eye on one's own advert, which says that others see it like that.
- A card of text has `CardArrow` in its corner, since a phone has no pointer. A
  card that leads nowhere has neither the arrow nor a shadow under the pointer.
- The parts of an area are tabs under the header (`AreaTabs`), filled in from
  `src/settings/features.ts`. Their names in `areaTabs` are short: three stand
  next to each other on a phone of 320 px.
- The owner of an advert opens the same page as everybody else, with `OwnerBar`
  above it. Buttons for the others are in `OthersOnly`, where they do nothing.

## Tailwind

- Only names from the scale. (T) No sizes such as `w-[327px]`; when a layout
  really needs one, name it in `src/index.css`.
- (T) No `style={{…}}`, except for a value known only when the page runs. Pass
  that as a CSS variable.
- Colours by meaning (`bg-primary`, `text-muted-foreground`), never a shade.
  Checked by `theme.test.ts`.
- Phone first: classes without a prefix are for the phone, `sm:`, `md:` and
  `lg:` add to them. `max-sm:` only to take something away on phones.
- Join classes with `cn()`. Variants belong in `cva`, not in conditions at the
  place of use.
- `className` on a shared component is for its place: margin, width, order.
  Another colour, height or corner is a variant of the component.
- `size-4` instead of `h-4 w-4`. Space between items is `gap-*` on the parent,
  not a margin on each.
- No `@apply` in new code and no new CSS files.

## Sizes

| What | Value |
| --- | --- |
| Space | 1, 1.5, 2, 3, 4, 6, 8; between sections 12 or 16 |
| Edge of the page | `px-4`, from `sm` `px-6`, from `lg` `px-8` |
| Inside a card | 4 on a phone, 6 otherwise |
| Corners | controls `lg`, cards and dialogs `xl`, badges and photos of people `full` |
| Shadow | cards and controls `xs`, a card under the pointer `md`, what floats above the page `lg`, nothing else |
| Text | body `base` on phones in fields and messages, otherwise `sm`; notes `xs` |
| Smallest text | 13 px on a phone (`xs`; `sm` is 15 px there), 12 px otherwise. Save space on gaps, never on the size of text (T: `smoke-compact.spec.ts`) |
| Headings | semibold; page `2xl`, from `sm` `3xl`; section `xl`; card `lg` |
| Icons | 4 in text and buttons, 5 alone, 12 in an empty page |
| Width of a page | text `3xl`, form `2xl`, lists `7xl` |

- What is tapped is at least 44 px high on a phone.
- Fields have 16 px text on phones, or an iPhone zooms in.

## When something does not load

`LoadFailed` from `src/components/common`, in the place where the content would
be: a sentence on what is missing and one button to try again. No other box,
link or colour for it.

## Buttons

- One `default` button in a view: the main action. Others are `outline`, in
  lists and headers `ghost`, in text `link`, for deleting `destructive`.
- `secondary` (clay) at most once on a page.
- (T) The older variants `primary`, `amber`, `success`, `error` and `warning`
  are not used in new code and go away.
- A button says what happens: "Save advert", not "OK".

## Forms

- Every field has a `Label` that stays visible. A placeholder is an example,
  not a label.
- Every field a member fills in has a question mark: `help="stay.title"` on the
  shared field, `Label`, `Legend` or `Choice`. The text is in `help.json`, one or
  two short sentences about what to fill in. No hints under the fields.
  Filters and search have none, and the labels do not say "optional".
  The administration is in Czech only: there `Field` takes the sentence itself.
- The answers fit the question: "What kind of place is it" is not answered by
  "Tent". An answer the form does not offer is not in the help either.
- No decorative icons in forms and notices.
- What the form refuses when it is empty has a star, and nothing else has:
  `required` on the shared field or on `Label`, and `required` or
  `aria-required` on the control. Never a star in a text.
- One column on a phone. The right keyboard (`inputMode`, `type`,
  `autoComplete`) for every field.
- A mistake is written under the field in words, with `aria-invalid` and
  `aria-describedby`. The first wrong field gets focus.
- Sending disables the button and shows `loading`; what was typed stays after
  an error.
- A long form is filled in by steps: `useFormSteps`, `StepForm` and
  `StepSummary` from `src/components/forms/steps`. Three to five steps, the last
  one to check. The steps, their fields and what may be wrong are in one file
  next to the form, such as `listing-steps.ts`. What exists already is changed
  with `editing`, which opens every step at once.

## Every screen

- Says what it shows while loading, when empty and after an error. An empty
  screen says what to do next.
- Works at 320 px without scrolling sideways, in light and dark mode, with a
  keyboard and with a screen reader. An icon alone has an `aria-label`.
- Texts come from `public/locales`, in all 16 languages. German is the test of
  length. No emoji.

## Changing old code

Older screens break these rules. `tests/unit/ui-rules.limits.json` holds how
many times each file does, and the numbers may only go down.

- Whoever changes a screen for another reason does not have to rewrite it, but
  adds nothing against the rules.
- After a clean-up run `UPDATE_UI_LIMITS=1 npx vitest run tests/unit/ui-rules`.
  It refuses to write a higher number.
- A change of looks comes with photographs before and after, at 390 and
  1280 px. Behaviour, texts and test ids stay unless the change is about them.

## Exceptions

- Server-rendered pages in `api/` and e-mails cannot use React components. They
  follow the colours and sizes only.
- A map and other parts drawn by a library keep the library's elements. A map starts
  with `src/components/maps/street-map.ts`, or `map-setup.tsx` in react-leaflet: they name
  its buttons and stop its movement for people who asked for less. Each pin has a `title`.
- A hidden field for choosing files stays `<input type="file">`.
