/** The languages the app is available in. */
export type LanguageCode = 'de' | 'en';

/** An entry of the language selection. */
export interface LanguageOption {
  code: LanguageCode;
  /** The short name on the switch, like `DE`. */
  label: string;
  /** The full name in its own language, like `Deutsch`. */
  name: string;
}
