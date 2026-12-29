import { useStore } from "@nanostores/react"
import arFlag from "circle-flags/flags/language/ar.svg"
import bnFlag from "circle-flags/flags/language/bn.svg"
import enFlag from "circle-flags/flags/language/en.svg"
import esFlag from "circle-flags/flags/language/es.svg"
import frFlag from "circle-flags/flags/language/fr.svg"
import hiFlag from "circle-flags/flags/language/hi.svg"
import trFlag from "circle-flags/flags/language/tr.svg"
import zhFlag from "circle-flags/flags/language/zh.svg"
import { atom } from "nanostores"
import { ar } from "../texts/ar.ts"
import { bn } from "../texts/bn.ts"
import { en, type Texts } from "../texts/en.ts"
import { es } from "../texts/es.ts"
import { fr } from "../texts/fr.ts"
import { hi } from "../texts/hi.ts"
import { tr } from "../texts/tr.ts"
import { zh } from "../texts/zh.ts"

/** Each language by its own name. */
export const languages = {
  en: { name: "English", flag: enFlag, texts: en },
  zh: { name: "中文", flag: zhFlag, texts: zh },
  hi: { name: "हिन्दी", flag: hiFlag, texts: hi },
  es: { name: "Español", flag: esFlag, texts: es },
  ar: { name: "العربية", flag: arFlag, texts: ar },
  fr: { name: "Français", flag: frFlag, texts: fr },
  bn: { name: "বাংলা", flag: bnFlag, texts: bn },
  tr: { name: "Türkçe", flag: trFlag, texts: tr },
}
export type Language = keyof typeof languages

const isLanguage = (code: string | undefined): code is Language =>
  code !== undefined && Object.hasOwn(languages, code)

const key = "openotate:language"
const known = [localStorage.getItem(key) ?? "", ...navigator.languages]
  .map((code) => code.split("-")[0])
  .find(isLanguage)

/** The owner's choice, else the first language of the browser that is there. */
export const $language = atom<Language>(known ?? "en")

// The editor and the site in it are two documents.
addEventListener("storage", ({ key: changed, newValue }) => {
  if (changed === key && newValue && isLanguage(newValue)) $language.set(newValue)
})

export function chooseLanguage(language: Language): void {
  $language.set(language)
  localStorage.setItem(key, language)
}

export const texts = (): Texts => languages[$language.get()].texts
export const useTexts = (): Texts => languages[useStore($language)].texts
