import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AudioPlayer } from './audio-player';

describe('AudioPlayer', () => {
  let component: AudioPlayer;
  let fixture: ComponentFixture<AudioPlayer>;
  let emitted: boolean[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AudioPlayer],
    }).compileComponents();

    fixture = TestBed.createComponent(AudioPlayer);
    component = fixture.componentInstance;
    emitted = [];
    component.playing.subscribe((playing) => emitted.push(playing));
  });

  function audio(): HTMLAudioElement {
    return fixture.nativeElement.querySelector('audio');
  }

  it('should play a new extract', async () => {
    const play = spyOn(HTMLMediaElement.prototype, 'play').and.resolveTo();
    fixture.componentRef.setInput('src', 'https://cdn.example/1.mp3');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(audio().src).toBe('https://cdn.example/1.mp3');
    expect(play).toHaveBeenCalled();
    expect(emitted).toEqual([true]);
    expect(component.active()).toBeTrue();
  });

  it('should offer a button when the browser blocks the sound', async () => {
    spyOn(HTMLMediaElement.prototype, 'play').and.rejectWith(new Error('blocked'));
    fixture.componentRef.setInput('src', 'https://cdn.example/1.mp3');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(emitted).toEqual([false]);
    expect(fixture.nativeElement.querySelector('button.play')).not.toBeNull();
  });

  it('should stop without extract', () => {
    const pause = spyOn(HTMLMediaElement.prototype, 'pause');
    fixture.componentRef.setInput('src', null);
    fixture.detectChanges();
    expect(pause).toHaveBeenCalled();
    expect(component.active()).toBeFalse();
  });

  it('should emit when the extract ends', () => {
    let ended = false;
    component.ended.subscribe(() => (ended = true));
    audio().dispatchEvent(new Event('ended'));
    expect(ended).toBeTrue();
  });
});
