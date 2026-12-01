import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ThemeCard } from './theme-card';
import { Theme } from '../catalogue';

describe('ThemeCard', () => {
  let component: ThemeCard;
  let fixture: ComponentFixture<ThemeCard>;
  const theme: Theme = { id: 'genre-rap', name: 'Rap', category: 'Genres', coverUrl: null };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ThemeCard] });
    fixture = TestBed.createComponent(ThemeCard);
    component = fixture.componentInstance;
    component.theme = theme;
    fixture.detectChanges();
  });

  it('should show the name and the category', () => {
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Rap');
    expect(text).toContain('Genres');
  });

  it('should emit the theme when clicked', () => {
    spyOn(component.selected, 'emit');
    fixture.nativeElement.querySelector('button').click();
    expect(component.selected.emit).toHaveBeenCalledWith(theme);
  });
});
