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
import { ThemeService } from '../../core/services/theme';
import { THEME_OPTIONS } from '../../shared/models/theme.data';
import { Theme } from '../../shared/models/theme.model';

const HEADER_LOGOS: Record<Theme, string> = {
  light: '/assets/icons/header_logo.svg',
  dark: '/assets/icons/login_logo_white.svg',
};

@Component({
  host: {
    '(document:click)': 'closeOnOutsideClick($event)',
    '(document:keydown.escape)': 'handleEscape()',
  },
  imports: [RouterLink, TranslatePipe],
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
  private readonly themeInputs = viewChildren<ElementRef<HTMLInputElement>>('themeInput');
  protected readonly theme = inject(ThemeService);
  protected readonly themeOptions = THEME_OPTIONS;
  /** The logo that fits the active theme. */
  protected readonly logoSrc = computed(() => HEADER_LOGOS[this.theme.activeTheme()]);
  protected readonly isAppearanceOpen = signal(false);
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
    this.isAppearanceOpen.set(false);
    this.isMenuOpen.set(true);
  }

  /** Shows the appearance view and moves the focus to the selected theme. */
  protected openAppearance(): void {
    this.isAppearanceOpen.set(true);
    afterNextRender(() => this.focusCheckedTheme(), { injector: this.injector });
  }

  /** Goes back to the main menu and moves the focus to the appearance button. */
  protected closeAppearance(): void {
    this.isAppearanceOpen.set(false);
    afterNextRender(() => this.appearanceButton()?.nativeElement.focus(), {
      injector: this.injector,
    });
  }

  /** Moves the focus to the radio button of the selected theme. */
  private focusCheckedTheme(): void {
    const checkedInput = this.themeInputs().find((input) => input.nativeElement.checked);
    checkedInput?.nativeElement.focus();
  }

  /** Closes the user menu. */
  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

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
