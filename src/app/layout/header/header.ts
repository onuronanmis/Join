import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth';
import { LanguageService } from '../../core/services/language';
import { ThemeService } from '../../core/services/theme';
import { LanguageSwitch } from '../../shared/components/language-switch/language-switch';
import { StableText } from '../../shared/components/stable-text/stable-text';
import { LANGUAGE_OPTIONS } from '../../shared/models/language.data';
import { THEME_OPTIONS } from '../../shared/models/theme.data';
import { Theme } from '../../shared/models/theme.model';

/** A sub-view of the user menu. Without one, the main menu is shown. */
type MenuView = 'appearance' | 'language';

const HEADER_LOGOS: Record<Theme, string> = {
  light: '/assets/icons/header_logo.svg',
  dark: '/assets/icons/login_logo_white.svg',
};

/** The header with the help link and the user menu for theme, language and logout. */
@Component({
  host: {
    '(document:click)': 'closeOnOutsideClick($event)',
    '(document:keydown.escape)': 'handleEscape()',
  },
  imports: [LanguageSwitch, RouterLink, StableText, TranslatePipe],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly appearanceButton = viewChild<ElementRef<HTMLButtonElement>>('appearanceButton');
  private readonly languageButton = viewChild<ElementRef<HTMLButtonElement>>('languageButton');
  private readonly themeInputs = viewChildren<ElementRef<HTMLInputElement>>('themeInput');
  private readonly languageInputs = viewChildren<ElementRef<HTMLInputElement>>('languageInput');
  protected readonly theme = inject(ThemeService);
  protected readonly themeOptions = THEME_OPTIONS;
  protected readonly languageService = inject(LanguageService);
  protected readonly languageOptions = LANGUAGE_OPTIONS;
  /** The logo that fits the active theme. */
  protected readonly logoSrc = computed(() => HEADER_LOGOS[this.theme.activeTheme()]);
  /** The open sub-view of the user menu, or `null` for the main menu. */
  protected readonly activeView = signal<MenuView | null>(null);
  /** The initials of the user, or `G` for guests. */
  protected readonly initials = computed(() => {
    const [first = '', ...rest] = this.authService.userName().trim().split(/\s+/);
    if (this.authService.isGuest() || !first) return 'G';
    return (first.charAt(0) + (rest.at(-1) ?? '').charAt(0)).toUpperCase();
  });
  readonly isMenuOpen = signal(false);

  /** Opens or closes the user menu. */
  toggleMenu(): void {
    if (this.isMenuOpen()) {
      this.closeMenu();
      return;
    }
    this.activeView.set(null);
    this.isMenuOpen.set(true);
  }

  /**
   * Shows a view of the menu and moves the focus to its selected choice.
   * @param view The view to show.
   */
  protected openView(view: MenuView): void {
    this.activeView.set(view);
    afterNextRender(() => this.focusCheckedChoice(view), { injector: this.injector });
  }

  /** Goes back to the main menu and moves the focus to the button of the closed view. */
  protected closeView(): void {
    const view = this.activeView();
    this.activeView.set(null);
    afterNextRender(() => this.getViewButton(view)?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  /**
   * Moves the focus to the radio button of the selected choice in a view.
   * @param view The view that holds the choices.
   */
  private focusCheckedChoice(view: MenuView): void {
    const inputs = view === 'appearance' ? this.themeInputs() : this.languageInputs();
    inputs.find((input) => input.nativeElement.checked)?.nativeElement.focus();
  }

  /**
   * Finds the button in the main menu that opens a view.
   * @param view The view that the button opens.
   * @returns The button, or `undefined` while it is not in the page.
   */
  private getViewButton(view: MenuView | null): ElementRef<HTMLButtonElement> | undefined {
    return view === 'language' ? this.languageButton() : this.appearanceButton();
  }

  /** Closes the user menu. */
  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  /** Closes the menu, logs out and opens the login page if that worked. */
  protected async logOut(): Promise<void> {
    this.closeMenu();
    const isLoggedOut = await this.authService.logOut();
    if (isLoggedOut) await this.router.navigateByUrl('/');
  }

  /** Closes the open user menu and moves the focus back to the initials button. */
  handleEscape(): void {
    if (!this.isMenuOpen()) return;
    this.closeMenu();
    this.menuButton()?.nativeElement.focus();
  }

  /**
   * Closes the user menu when the click target lies outside the header.
   * @param event The document click event.
   */
  closeOnOutsideClick(event: MouseEvent): void {
    const isInsideHeader = this.hostElement.nativeElement.contains(event.target as Node);
    if (!isInsideHeader) this.closeMenu();
  }
}
