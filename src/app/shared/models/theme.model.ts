/** The mode the user can choose. `system` follows the device setting. */
export type ThemeMode = 'light' | 'dark' | 'system';

/** A theme that can be shown, so `system` is already resolved. */
export type Theme = Exclude<ThemeMode, 'system'>;

/** An entry of the theme selection. */
export interface ThemeOption {
  value: ThemeMode;
  /** The translation key of the label. */
  labelKey: string;
}
