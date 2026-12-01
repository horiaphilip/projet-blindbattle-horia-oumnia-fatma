import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CatalogueService } from './catalogue-service';

describe('CatalogueService', () => {
  let service: CatalogueService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogueService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should get the themes', () => {
    service.getThemes().subscribe((themes) => expect(themes.length).toBe(1));
    const request = httpTesting.expectOne('/api/themes');
    expect(request.request.method).toBe('GET');
    request.flush([
      { id: 'chart-world', name: 'Top Monde', category: 'Classements', coverUrl: null },
    ]);
  });

  it('should get a theme with the difficulty', () => {
    service.getTheme('genre-rock', 'HARD').subscribe();
    const request = httpTesting.expectOne(
      (req) => req.url === '/api/themes/genre-rock' && req.params.get('difficulty') === 'HARD',
    );
    request.flush({ theme: {}, difficulty: 'HARD', tracks: [] });
  });

  it('should search artists with the query as a parameter', () => {
    service.searchArtists('daft punk&co').subscribe();
    const request = httpTesting.expectOne(
      (req) => req.url === '/api/artists/search' && req.params.get('q') === 'daft punk&co',
    );
    request.flush([]);
  });

  it('should get the top tracks of an artist', () => {
    service.getArtistTop(5542).subscribe();
    httpTesting.expectOne('/api/artists/5542/top').flush([]);
  });

  it('should search tracks with the query as a parameter', () => {
    service.searchTracks('stromae').subscribe();
    const request = httpTesting.expectOne(
      (req) => req.url === '/api/tracks/search' && req.params.get('q') === 'stromae',
    );
    request.flush([]);
  });
});
