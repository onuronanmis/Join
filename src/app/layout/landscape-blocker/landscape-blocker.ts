import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  imports: [TranslatePipe],
  selector: 'app-landscape-blocker',
  styleUrl: './landscape-blocker.scss',
  templateUrl: './landscape-blocker.html',
})
export class LandscapeBlocker {}
