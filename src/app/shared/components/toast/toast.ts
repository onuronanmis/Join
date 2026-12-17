import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ToastService } from '../../../core/services/toast';

/** Shows the current message of the `ToastService`. */
@Component({
  imports: [TranslatePipe],
  selector: 'app-toast',
  styleUrl: './toast.scss',
  templateUrl: './toast.html',
})
export class Toast {
  protected readonly toastService = inject(ToastService);
}
