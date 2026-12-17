import { Component, input } from '@angular/core';

/** The error message below a form field. It keeps its space, so nothing moves. */
@Component({
  imports: [],
  selector: 'app-form-error',
  styleUrl: './form-error.scss',
  templateUrl: './form-error.html',
})
export class FormError {
  readonly message = input('');
}
