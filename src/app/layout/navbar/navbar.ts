import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth';
import { LanguageSwitch } from '../../shared/components/language-switch/language-switch';
import { LOG_IN_ITEM, NAVIGATION_ITEMS } from '../navigation-items.data';

/** The sidebar with the main navigation on desktop. */
@Component({
  imports: [LanguageSwitch, RouterLink, RouterLinkActive, TranslatePipe],
  selector: 'app-navbar',
  styleUrl: './navbar.scss',
  templateUrl: './navbar.html',
})
export class Navbar {
  protected readonly authService = inject(AuthService);
  /** The navigation entries, or only the login entry while nobody is logged in. */
  protected readonly navigationItems = computed(() =>
    this.authService.isLoggedOut() ? [LOG_IN_ITEM] : NAVIGATION_ITEMS,
  );
}
