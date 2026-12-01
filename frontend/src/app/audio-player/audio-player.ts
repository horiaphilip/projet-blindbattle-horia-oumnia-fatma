import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  ViewChild,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-audio-player',
  imports: [],
  templateUrl: './audio-player.html',
  styleUrl: './audio-player.scss',
})
export class AudioPlayer implements OnChanges, OnDestroy {
  @ViewChild('audio', { static: true }) audio!: ElementRef<HTMLAudioElement>;
  @Input() src: string | null = null;
  @Output() playing = new EventEmitter<boolean>();
  @Output() ended = new EventEmitter<void>();
  public blocked = signal<boolean>(false);
  public active = signal<boolean>(false);

  ngOnChanges(): void {
    const audio = this.audio.nativeElement;
    if (this.src === null) {
      audio.pause();
      this.active.set(false);
      this.blocked.set(false);
      return;
    }
    audio.src = this.src;
    this.play();
  }

  ngOnDestroy(): void {
    this.audio.nativeElement.pause();
  }

  public play() {
    this.audio.nativeElement
      .play()
      .then(() => {
        this.blocked.set(false);
        this.active.set(true);
        this.playing.emit(true);
      })
      .catch(() => {
        this.blocked.set(true);
        this.active.set(false);
        this.playing.emit(false);
      });
  }

  public onEnded() {
    this.active.set(false);
    this.ended.emit();
  }
}
