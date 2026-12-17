import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthService } from '../../core/services/auth';
import { LOG_IN_ITEM, NAVIGATION_ITEMS } from '../navigation-items.data';

/** The navigation at the bottom of the screen on tablets and phones. */
@Component({
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  selector: 'app-footer',
  styleUrl: './footer.scss',
  templateUrl: './footer.html',
})
export class Footer {
  protected readonly authService = inject(AuthService);
  /** The navigation entries, or only the login entry while nobody is logged in. */
  protected readonly navigationItems = computed(() =>
    this.authService.isLoggedOut() ? [LOG_IN_ITEM] : NAVIGATION_ITEMS,
  );
}
