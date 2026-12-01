import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Podium } from './podium';

describe('Podium', () => {
  let fixture: ComponentFixture<Podium>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Podium],
    }).compileComponents();

    fixture = TestBed.createComponent(Podium);
  });

  it('should show only the first three players', () => {
    fixture.componentRef.setInput('standings', [
      { playerId: 1, nickname: 'Ana', score: 3000 },
      { playerId: 2, nickname: 'Bob', score: 2000 },
      { playerId: 3, nickname: 'Zoé', score: 1000 },
      { playerId: 4, nickname: 'Léa', score: 500 },
    ]);
    fixture.detectChanges();
    const steps: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('.step'));
    expect(steps.length).toBe(3);
    expect(steps[0].classList).toContain('step-1');
    expect(steps[0].textContent).toContain('Ana');
    expect(steps[0].textContent).toContain('3000 pts');
    expect(fixture.nativeElement.textContent).not.toContain('Léa');
  });

  it('should stay empty without players', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.step').length).toBe(0);
  });
});
