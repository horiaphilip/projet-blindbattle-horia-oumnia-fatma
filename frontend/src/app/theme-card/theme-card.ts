import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Theme } from '../catalogue';

@Component({
  selector: 'app-theme-card',
  imports: [],
  templateUrl: './theme-card.html',
  styleUrl: './theme-card.scss',
})
export class ThemeCard {
  @Input() theme!: Theme;
  @Output() selected = new EventEmitter<Theme>();

  public select() {
    this.selected.emit(this.theme);
  }
}
