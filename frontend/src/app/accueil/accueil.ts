import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HeroScene } from '../hero-scene/hero-scene';

@Component({
  selector: 'app-accueil',
  imports: [RouterLink, HeroScene],
  templateUrl: './accueil.html',
  styleUrl: './accueil.scss',
})
export class Accueil {}
