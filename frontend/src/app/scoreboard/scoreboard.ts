import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';
import { Standing } from '../game';
import { PointsPipe } from '../points-pipe';

@Component({
  selector: 'app-scoreboard',
  imports: [NgClass, PointsPipe],
  templateUrl: './scoreboard.html',
  styleUrl: './scoreboard.scss',
})
export class Scoreboard {
  @Input() standings: Standing[] = [];
  @Input() highlight: number | null = null;
  @Input() showPoints: boolean = false;
  @Input() limit: number = 0;

  public visible(): Standing[] {
    return this.limit > 0 ? this.standings.slice(0, this.limit) : this.standings;
  }
}
