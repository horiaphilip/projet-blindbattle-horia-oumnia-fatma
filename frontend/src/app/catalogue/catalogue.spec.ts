import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { Catalogue } from './catalogue';

describe('Catalogue', () => {
  let component: Catalogue;
  let fixture: ComponentFixture<Catalogue>;
  let httpTesting: HttpTestingController;
  const themes = [
    { id: 'chart-world', name: 'Top Monde', category: 'Classements', coverUrl: null },
    { id: 'chart-fr', name: 'Top France', category: 'Classements', coverUrl: null },
    { id: 'genre-rock', name: 'Rock', category: 'Genres', coverUrl: null },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Catalogue],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(Catalogue);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should show the themes grouped by category', () => {
    httpTesting.expectOne('/api/themes').flush(themes);
    fixture.detectChanges();
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Top France');
    expect(text).toContain('Rock');
    expect(component.groups().map((group) => group.category)).toEqual(['Classements', 'Genres']);
  });

  it('should show an error when the themes cannot be loaded', () => {
    httpTesting.expectOne('/api/themes').flush(null, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger les thèmes');
  });

  it('should send one artist search after the user stops typing', fakeAsync(() => {
    httpTesting.expectOne('/api/themes').flush(themes);
    component.search.setValue('st');
    tick(100);
    component.search.setValue('str');
    tick(300);
    const request = httpTesting.expectOne(
      (req) => req.url === '/api/artists/search' && req.params.get('q') === 'str',
    );
    request.flush([{ id: 5542, name: 'Stromae', pictureUrl: null }]);
    fixture.detectChanges();
    expect(component.artistThemes()[0].id).toBe('artist-5542');
    expect(fixture.nativeElement.textContent).toContain('100% Stromae');
  }));

  it('should not search with less than two characters', fakeAsync(() => {
    httpTesting.expectOne('/api/themes').flush(themes);
    component.search.setValue('s');
    tick(300);
    httpTesting.expectNone((req) => req.url === '/api/artists/search');
  }));

  it('should show the first tracks of a theme in the preview', () => {
    httpTesting.expectOne('/api/themes').flush(themes);
    component.setDifficulty('HARD');
    component.showPreview(themes[2]);
    const tracks = Array.from({ length: 12 }, (_, i) => ({
      id: i + 1,
      deezerId: 100 + i,
      title: 'Titre ' + (i + 1),
      artist: 'Artiste',
      album: null,
      coverUrl: null,
      rank: 1000 - i,
      durationSeconds: 65,
      hasPreview: i !== 0,
    }));
    httpTesting
      .expectOne(
        (req) => req.url === '/api/themes/genre-rock' && req.params.get('difficulty') === 'HARD',
      )
      .flush({ theme: themes[2], difficulty: 'HARD', tracks });
    fixture.detectChanges();
    const items = fixture.nativeElement.querySelectorAll('.tracks li');
    expect(items.length).toBe(10);
    expect(items[0].textContent).toContain('1:05');
    expect(items[0].textContent).toContain("pas d'extrait");
  });

  it('should open the game creation with the theme and the difficulty', () => {
    httpTesting.expectOne('/api/themes').flush(themes);
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate');
    component.setDifficulty('HARD');
    component.choose(themes[2]);
    expect(router.navigate).toHaveBeenCalledWith(['/partie/nouvelle'], {
      queryParams: { theme: 'genre-rock', difficulty: 'HARD', name: 'Rock' },
    });
  });
});
