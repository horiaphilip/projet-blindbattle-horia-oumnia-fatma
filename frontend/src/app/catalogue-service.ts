import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Artist, Theme, ThemeDetail, Track } from './catalogue';
import { Difficulty } from './game';

@Injectable({
  providedIn: 'root',
})
export class CatalogueService {
  private apiUrl: string = '/api';

  constructor(private http: HttpClient) {}

  public getThemes(): Observable<Theme[]> {
    return this.http.get<Theme[]>(this.apiUrl + '/themes');
  }

  public getTheme(id: string, difficulty: Difficulty): Observable<ThemeDetail> {
    const params = new HttpParams().set('difficulty', difficulty);
    return this.http.get<ThemeDetail>(this.apiUrl + '/themes/' + encodeURIComponent(id), {
      params,
    });
  }

  public searchArtists(query: string): Observable<Artist[]> {
    const params = new HttpParams().set('q', query);
    return this.http.get<Artist[]>(this.apiUrl + '/artists/search', { params });
  }

  public getArtistTop(id: number): Observable<Track[]> {
    return this.http.get<Track[]>(this.apiUrl + '/artists/' + id + '/top');
  }

  public searchTracks(query: string): Observable<Track[]> {
    const params = new HttpParams().set('q', query);
    return this.http.get<Track[]>(this.apiUrl + '/tracks/search', { params });
  }
}
