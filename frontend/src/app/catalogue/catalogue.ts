import { Component, DestroyRef, OnInit, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { Artist, Theme, ThemeDetail } from '../catalogue';
import { CatalogueService } from '../catalogue-service';
import { DurationPipe } from '../duration-pipe';
import { Difficulty } from '../game';
import { ThemeCard } from '../theme-card/theme-card';

interface ThemeGroup {
  category: string;
  themes: Theme[];
}

@Component({
  selector: 'app-catalogue',
  imports: [ReactiveFormsModule, ThemeCard, DurationPipe],
  templateUrl: './catalogue.html',
  styleUrl: './catalogue.scss',
})
export class Catalogue implements OnInit {
  public themes = signal<Theme[]>([]);
  public loading = signal<boolean>(true);
  public error = signal<boolean>(false);
  public difficulty = signal<Difficulty>('EASY');
  public artists = signal<Artist[]>([]);
  public searching = signal<boolean>(false);
  public searchError = signal<boolean>(false);
  public previewTheme = signal<Theme | null>(null);
  public preview = signal<ThemeDetail | null>(null);
  public previewLoading = signal<boolean>(false);
  public previewError = signal<boolean>(false);
  public search = new FormControl<string>('', { nonNullable: true });
  public groups = computed<ThemeGroup[]>(() => {
    const groups: ThemeGroup[] = [];
    for (const theme of this.themes()) {
      const group = groups.find((g) => g.category === theme.category);
      if (group) {
        group.themes.push(theme);
      } else {
        groups.push({ category: theme.category, themes: [theme] });
      }
    }
    return groups;
  });
  public artistThemes = computed<Theme[]>(() =>
    this.artists().map((artist) => this.toTheme(artist)),
  );

  constructor(
    private catalogueService: CatalogueService,
    private router: Router,
    private destroyRef: DestroyRef,
  ) {}

  ngOnInit(): void {
    this.catalogueService.getThemes().subscribe({
      next: (themes) => {
        this.themes.set(themes);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
    this.search.valueChanges
      .pipe(
        debounceTime(300),
        map((query) => query.trim()),
        distinctUntilChanged(),
        tap((query) => {
          if (query.length < 2) {
            this.artists.set([]);
          }
        }),
        filter((query) => query.length >= 2),
        tap(() => {
          this.searching.set(true);
          this.searchError.set(false);
        }),
        switchMap((query) =>
          this.catalogueService.searchArtists(query).pipe(
            catchError(() => {
              this.searchError.set(true);
              return of([]);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((artists) => {
        this.artists.set(artists);
        this.searching.set(false);
      });
  }

  public setDifficulty(difficulty: Difficulty) {
    this.difficulty.set(difficulty);
    const theme = this.previewTheme();
    if (theme) {
      this.showPreview(theme);
    }
  }

  public showPreview(theme: Theme) {
    this.previewTheme.set(theme);
    this.preview.set(null);
    this.previewError.set(false);
    this.previewLoading.set(true);
    this.catalogueService.getTheme(theme.id, this.difficulty()).subscribe({
      next: (detail) => {
        this.preview.set(detail);
        this.previewLoading.set(false);
      },
      error: () => {
        this.previewError.set(true);
        this.previewLoading.set(false);
      },
    });
  }

  public closePreview() {
    this.previewTheme.set(null);
    this.preview.set(null);
  }

  public choose(theme: Theme) {
    this.router.navigate(['/partie/nouvelle'], {
      queryParams: { theme: theme.id, difficulty: this.difficulty(), name: theme.name },
    });
  }

  private toTheme(artist: Artist): Theme {
    return {
      id: 'artist-' + artist.id,
      name: '100% ' + artist.name,
      category: 'Artiste',
      coverUrl: artist.pictureUrl,
    };
  }
}
