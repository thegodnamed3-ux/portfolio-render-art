import { useI18n, type Lang } from "@/lib/i18n";

/** What each discipline is called in a photo description, per language. */
const KIND: Record<string, Record<Lang, string>> = {
  portraits: { en: "Portrait photography", et: "Portreefotograafia", ru: "Портретная фотосъёмка" },
  couples: { en: "Couple photography", et: "Paarifotograafia", ru: "Фотосессия для пары" },
  commercial: { en: "Commercial photography", et: "Ärifotograafia", ru: "Коммерческая фотосъёмка" },
  automotive: { en: "Car photography", et: "Autofotograafia", ru: "Автомобильная фотосъёмка" },
  video: { en: "Video production", et: "Videograafia", ru: "Видеосъёмка" },
};
const IN_TALLINN: Record<Lang, string> = { en: "in Tallinn", et: "Tallinnas", ru: "в Таллине" };
const NAME: Record<Lang, string> = { en: "Gor Arsakjan", et: "Gor Aršakjan", ru: "Гор Аршакян" };

/** Alt text for a photo, so it can be found in Google Images: "Portrait photography in Tallinn — Anna · Gor Arsakjan". */
export function photoAlt(lang: Lang, category?: string | null, title?: string | null) {
  const kind = (category && KIND[category]?.[lang]) || { en: "Photography", et: "Fotograafia", ru: "Фотосъёмка" }[lang];
  return `${kind} ${IN_TALLINN[lang]}${title ? ` — ${title}` : ""} · ${NAME[lang]}`;
}

export function usePhotoAlt() {
  const { lang } = useI18n();
  return (category?: string | null, title?: string | null) => photoAlt(lang, category, title);
}
