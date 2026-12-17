import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LandscapeBlocker } from './layout/landscape-blocker/landscape-blocker';
import { Toast } from './shared/components/toast/toast';

/** The root component with the router outlet, the toast and the landscape blocker. */
@Component({
  imports: [RouterOutlet, LandscapeBlocker, Toast],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
