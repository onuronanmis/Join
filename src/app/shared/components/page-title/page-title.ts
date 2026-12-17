import { Component, input } from '@angular/core';
import { StableText } from '../stable-text/stable-text';

/** The heading of a page with a short line next to it. */
@Component({
  imports: [StableText],
  selector: 'app-page-title',
  styleUrl: './page-title.scss',
  templateUrl: './page-title.html',
})
export class PageTitle {
  readonly headingKey = input.required<string>();
  readonly subheadingKey = input.required<string>();
}
