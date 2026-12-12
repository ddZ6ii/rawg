/**
 * Static snapshot of GET /api/genres?ordering=name
 * (local backend → RAWG /genres), fetched 2026-12-09.
 * Trimmed to GenreSchema fields. Seeds the genre queries as initialData;
 * refreshed in the background (see withStaticSnapshot). Also the list `?genre=`
 * slugs are checked against: refreshing it is how a new RAWG genre becomes
 * valid in URLs (see docs/adr/0001-game-query-in-the-url.md).
 */
import type { Genre, GenresPaginatedResponse } from '@rawg/shared'

const genresByName: Genre[] = [
  {
    id: 4,
    name: 'Action',
    image_background:
      'https://media.rawg.io/media/games/4a0/4a0a1316102366260e6f38fd2a9cfdce.jpg',
    slug: 'action',
  },
  {
    id: 3,
    name: 'Adventure',
    image_background:
      'https://media.rawg.io/media/games/b54/b54598d1d5cc31899f4f0a7e3122a7b0.jpg',
    slug: 'adventure',
  },
  {
    id: 11,
    name: 'Arcade',
    image_background:
      'https://media.rawg.io/media/screenshots/12e/12ee2600684863837596c0dbb1923fca.jpg',
    slug: 'arcade',
  },
  {
    id: 28,
    name: 'Board Games',
    image_background:
      'https://media.rawg.io/media/screenshots/edc/edc436cb992c4454d184ee300add4906.jpeg',
    slug: 'board-games',
  },
  {
    id: 17,
    name: 'Card',
    image_background:
      'https://media.rawg.io/media/screenshots/4a0/4a0f7b914b8e9e05abd6bbd480ed2b9d.jpg',
    slug: 'card',
  },
  {
    id: 40,
    name: 'Casual',
    image_background:
      'https://media.rawg.io/media/games/fae/faebf3c8cbf30db3f46bfbecf6ada3d6.jpg',
    slug: 'casual',
  },
  {
    id: 34,
    name: 'Educational',
    image_background:
      'https://media.rawg.io/media/screenshots/cb0/cb0c8c4d8b91ebd7f74ec6054ab66105.jpg',
    slug: 'educational',
  },
  {
    id: 19,
    name: 'Family',
    image_background:
      'https://media.rawg.io/media/games/199/1996ab6448cadb2ce4bea31536466333.jpg',
    slug: 'family',
  },
  {
    id: 6,
    name: 'Fighting',
    image_background:
      'https://media.rawg.io/media/games/7ca/7ca90d463ea0c0252e7d01afe897ffa8.jpg',
    slug: 'fighting',
  },
  {
    id: 51,
    name: 'Indie',
    image_background:
      'https://media.rawg.io/media/games/e04/e04963f3ac4c4fa83a1dc0b9231e50db.jpg',
    slug: 'indie',
  },
  {
    id: 59,
    name: 'Massively Multiplayer',
    image_background:
      'https://media.rawg.io/media/games/c3b/c3be1d5f55cb9324c97ccb7aaaf42ad4.jpg',
    slug: 'massively-multiplayer',
  },
  {
    id: 83,
    name: 'Platformer',
    image_background:
      'https://media.rawg.io/media/games/cd3/cd3c9c7d3e95cb1608fd6250f1b90b7a.jpg',
    slug: 'platformer',
  },
  {
    id: 7,
    name: 'Puzzle',
    image_background:
      'https://media.rawg.io/media/games/3ef/3eff92562640e452d3487c04ba6d7fae.jpg',
    slug: 'puzzle',
  },
  {
    id: 1,
    name: 'Racing',
    image_background:
      'https://media.rawg.io/media/games/9e5/9e52a797f049e701d4eee84774a99007.jpg',
    slug: 'racing',
  },
  {
    id: 5,
    name: 'RPG',
    image_background:
      'https://media.rawg.io/media/games/a6c/a6ccd34125c594abf1a9c9821b9a715d.jpg',
    slug: 'role-playing-games-rpg',
  },
  {
    id: 2,
    name: 'Shooter',
    image_background:
      'https://media.rawg.io/media/games/198/1988a337305e008b41d7f536ce9b73f6.jpg',
    slug: 'shooter',
  },
  {
    id: 14,
    name: 'Simulation',
    image_background:
      'https://media.rawg.io/media/games/283/283e7e600366b0da7021883d27159b27.jpg',
    slug: 'simulation',
  },
  {
    id: 15,
    name: 'Sports',
    image_background:
      'https://media.rawg.io/media/screenshots/1be/1be2141edae05d4ba9858182b081e604.jpg',
    slug: 'sports',
  },
  {
    id: 10,
    name: 'Strategy',
    image_background:
      'https://media.rawg.io/media/games/f52/f5206d55f918edf8ee07803101106fa6.jpg',
    slug: 'strategy',
  },
]

export const paginatedGenresByName: GenresPaginatedResponse = {
  count: genresByName.length,
  next: null,
  previous: null,
  results: genresByName,
}
