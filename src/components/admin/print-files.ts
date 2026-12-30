/** What can be printed. The files are in public/print, see docs/administration.md. */
type PrintFile = {
  /** Name of the file and of its preview. */
  file: string;
  title: string;
  /** What it says in Czech, or where it belongs. */
  note: string;
};

export const PRINT_GROUPS: {
  title: string;
  size: string;
  files: PrintFile[];
}[] = [
  {
    title: "Samolepky na auto",
    size: "24 × 9 cm, rohy zaoblit na 6 mm",
    files: [
      {
        file: "car-for-sale",
        title: "For sale the day I fly home",
        note: "Na prodej v den, kdy poletím domů",
      },
      {
        file: "car-fruit",
        title: "Will pick fruit for petrol",
        note: "Natrhám ovoce za benzin",
      },
      {
        file: "car-thursday",
        title: "0 to 100 by Thursday",
        note: "Z nuly na sto do čtvrtka",
      },
      {
        file: "car-last-owner",
        title: "Last owner: a backpacker",
        note: "Poslední majitel: backpacker",
      },
      {
        file: "car-sand",
        title: "Sand included in the price",
        note: "Písek v ceně",
      },
      {
        file: "car-signal",
        title: "Not lost. Just no signal.",
        note: "Neztratili jsme se, jen není signál",
      },
      {
        file: "car-noodles",
        title: "Runs on noodles",
        note: "Jezdí na nudle",
      },
      {
        file: "car-88-days",
        title: "88 days and counting",
        note: "Jen pro Austrálii: práce kvůli druhému vízu",
      },
    ],
  },
  {
    title: "Kulatá a s QR kódem",
    size: "Kulatá průměr 7 cm, s QR kódem 7 × 9 cm a rohy zaoblit na 5 mm",
    files: [
      {
        file: "sticker-van",
        title: "Dodávka a hory",
        note: "Na notebooky, lahve a auta",
      },
      {
        file: "sticker-qr",
        title: "Need a job or a car?",
        note: "Na nástěnky a recepce, QR kód vede na web",
      },
    ],
  },
  {
    title: "Malé samolepky s vtipem",
    size: "10 × 5 cm, rohy zaoblit na 4 mm",
    files: [
      {
        file: "sticker-fruit-orange",
        title: "Will pick fruit for petrol",
        note: "Oranžová s jablkem",
      },
      {
        file: "sticker-fruit-light",
        title: "Will pick fruit for petrol",
        note: "Světlá s ovocem",
      },
      {
        file: "sticker-fruit-pump",
        title: "Will pick fruit for petrol",
        note: "Zelená s benzinovým stojanem",
      },
      {
        file: "sticker-fruit-gas",
        title: "Will pick fruit for gas",
        note: "Pro Kanadu, kde se benzinu říká gas",
      },
      {
        file: "sticker-noodles",
        title: "Runs on noodles",
        note: "Jezdí na nudle",
      },
      {
        file: "sticker-88-days",
        title: "88 days and counting",
        note: "Jen pro Austrálii",
      },
      {
        file: "sticker-for-sale",
        title: "For sale the day I fly home",
        note: "Na prodej v den, kdy poletím domů",
      },
    ],
  },
  {
    title: "Letáky do hostelů",
    size: "A5 k rozdání, A4 na nástěnku. Bez spadávky, k tisku na běžné tiskárně",
    files: [
      {
        file: "leaflet-en-a5",
        title: "Anglický leták A5",
        note: "QR kód vede na web",
      },
      {
        file: "leaflet-cs-a5",
        title: "Český leták A5",
        note: "QR kód vede na web",
      },
      {
        file: "leaflet-en-a4",
        title: "Anglický leták A4",
        note: "Stejný jako A5, jen větší",
      },
      {
        file: "leaflet-cs-a4",
        title: "Český leták A4",
        note: "Stejný jako A5, jen větší",
      },
    ],
  },
];

/** What the card given with a sticker promises for a photo. */
export const PHOTO_OFFER = { days: 7, photos: 100 };
