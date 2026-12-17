import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Footer } from '../footer/footer';
import { Header } from '../header/header';
import { Navbar } from '../navbar/navbar';

/** The frame around all inner pages: navigation, header and the page content. */
@Component({
  imports: [RouterOutlet, Header, Navbar, Footer],
  selector: 'app-main-layout',
  styleUrl: './main-layout.scss',
  templateUrl: './main-layout.html',
})
export class MainLayout {}
