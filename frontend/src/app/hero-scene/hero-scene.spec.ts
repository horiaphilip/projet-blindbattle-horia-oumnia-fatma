import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HeroScene } from './hero-scene';

describe('HeroScene', () => {
  let fixture: ComponentFixture<HeroScene>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroScene],
    }).compileComponents();

    fixture = TestBed.createComponent(HeroScene);
    fixture.detectChanges();
  });

  it('should render a canvas', () => {
    expect(fixture.nativeElement.querySelector('canvas')).toBeTruthy();
  });

  it('should stop cleanly when destroyed', () => {
    expect(() => fixture.destroy()).not.toThrow();
  });
});
