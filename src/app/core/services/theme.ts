import { DOCUMENT, Service, computed, effect, inject, signal } from '@angular/core';
import { Theme, ThemeMode } from '../../shared/models/theme.model';

const THEME_STORAGE_KEY = 'join-theme';
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

/** Manages light, dark and system mode and remembers the choice in the browser. */
@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly darkQuery = matchMedia(DARK_SCHEME_QUERY);
  private readonly isSystemDark = signal(this.darkQuery.matches);
  private readonly selectedMode = signal<ThemeMode>(this.loadMode());

  /** The mode chosen by the user, which can also be `system`. */
  readonly mode = this.selectedMode.asReadonly();
  /** The theme shown on the page, with `system` resolved to light or dark. */
  readonly activeTheme = computed(() => this.resolveTheme(this.mode(), this.isSystemDark()));

  /** Follows the system setting, applies the active theme and stores the chosen mode. */
  constructor() {
    this.darkQuery.addEventListener('change', (event) => this.isSystemDark.set(event.matches));
    effect(() => this.applyTheme(this.activeTheme()));
    effect(() => localStorage.setItem(THEME_STORAGE_KEY, this.mode()));
  }

  /**
   * Sets the theme mode chosen by the user.
   * @param mode The new mode: light, dark or system.
   */
  setMode(mode: ThemeMode): void {
    this.selectedMode.set(mode);
  }

  /**
   * Reads the stored mode from the local storage.
   * @returns The stored mode, or `light` if none or an unknown value is stored.
   */
  private loadMode(): ThemeMode {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return this.isThemeMode(stored) ? stored : 'light';
  }

  /**
   * Checks whether a stored value is a known theme mode.
   * @param value The value from the local storage.
   * @returns `true` if the value is light, dark or system.
   */
  private isThemeMode(value: string | null): value is ThemeMode {
    return value === 'light' || value === 'dark' || value === 'system';
  }

  /**
   * Turns the mode into the theme to show.
   * @param mode The chosen mode.
   * @param isSystemDark Whether the operating system is set to dark.
   * @returns The chosen theme, or the system theme if the mode is `system`.
   */
  private resolveTheme(mode: ThemeMode, isSystemDark: boolean): Theme {
    if (mode !== 'system') return mode;
    return isSystemDark ? 'dark' : 'light';
  }

  /**
   * Sets the theme on the root element without running the color transitions.
   * @param theme The theme to show.
   */
  private applyTheme(theme: Theme): void {
    const root = this.document.documentElement;
    if (root.getAttribute('data-theme') === theme) return;

    root.classList.add('is-theme-switching');
    root.setAttribute('data-theme', theme);
    this.flushStyles(root);
    root.classList.remove('is-theme-switching');
  }

  /**
   * Makes the browser compute the new styles at once, while transitions are still off.
   * @param element The element whose styles are computed.
   */
  private flushStyles(element: HTMLElement): void {
    getComputedStyle(element).getPropertyValue('color');
  }
}
