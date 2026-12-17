import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** Asks phone users in landscape mode to rotate their device. */
@Component({
  imports: [TranslatePipe],
  selector: 'app-landscape-blocker',
  styleUrl: './landscape-blocker.scss',
  templateUrl: './landscape-blocker.html',
})
export class LandscapeBlocker {}
