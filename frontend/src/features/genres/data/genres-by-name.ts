import type { Genre, GenresPaginatedResponse } from '@rawg/shared'

const genresByName: Genre[] = [
  {
    id: 4,
    name: 'Action',
    image_background:
      'https://media.rawg.io/media/games/737/737ea5662211d2e0bbd6f5989189e4f1.jpg',
  },
  {
    id: 3,
    name: 'Adventure',
    image_background:
      'https://media.rawg.io/media/games/2ad/2ad87a4a69b1104f02435c14c5196095.jpg',
  },
  {
    id: 11,
    name: 'Arcade',
    image_background:
      'https://media.rawg.io/media/screenshots/12e/12ee2600684863837596c0dbb1923fca.jpg',
  },
  {
    id: 28,
    name: 'Board Games',
    image_background:
      'https://media.rawg.io/media/screenshots/edc/edc436cb992c4454d184ee300add4906.jpeg',
  },
  {
    id: 17,
    name: 'Card',
    image_background:
      'https://media.rawg.io/media/screenshots/4a0/4a0f7b914b8e9e05abd6bbd480ed2b9d.jpg',
  },
  {
    id: 40,
    name: 'Casual',
    image_background:
      'https://media.rawg.io/media/screenshots/b20/b20a20205954f9765e82298dbd41e48a.jpg',
  },
  {
    id: 34,
    name: 'Educational',
    image_background:
      'https://media.rawg.io/media/screenshots/cb0/cb0c8c4d8b91ebd7f74ec6054ab66105.jpg',
  },
  {
    id: 19,
    name: 'Family',
    image_background:
      'https://media.rawg.io/media/games/199/1996ab6448cadb2ce4bea31536466333.jpg',
  },
  {
    id: 6,
    name: 'Fighting',
    image_background:
      'https://media.rawg.io/media/games/7ca/7ca90d463ea0c0252e7d01afe897ffa8.jpg',
  },
  {
    id: 51,
    name: 'Indie',
    image_background:
      'https://media.rawg.io/media/games/f46/f466571d536f2e3ea9e815ad17177501.jpg',
  },
  {
    id: 59,
    name: 'Massively Multiplayer',
    image_background:
      'https://media.rawg.io/media/games/c3b/c3be1d5f55cb9324c97ccb7aaaf42ad4.jpg',
  },
  {
    id: 83,
    name: 'Platformer',
    image_background:
      'https://media.rawg.io/media/games/cd3/cd3c9c7d3e95cb1608fd6250f1b90b7a.jpg',
  },
  {
    id: 7,
    name: 'Puzzle',
    image_background:
      'https://media.rawg.io/media/games/3ef/3eff92562640e452d3487c04ba6d7fae.jpg',
  },
  {
    id: 1,
    name: 'Racing',
    image_background:
      'https://media.rawg.io/media/games/9e5/9e52a797f049e701d4eee84774a99007.jpg',
  },
  {
    id: 5,
    name: 'RPG',
    image_background:
      'https://media.rawg.io/media/games/f6b/f6bed028b02369d4cab548f4f9337e81.jpg',
  },
  {
    id: 2,
    name: 'Shooter',
    image_background:
      'https://media.rawg.io/media/games/fc1/fc1307a2774506b5bd65d7e8424664a7.jpg',
  },
  {
    id: 14,
    name: 'Simulation',
    image_background:
      'https://media.rawg.io/media/games/b4e/b4e4c73d5aa4ec66bbf75375c4847a2b.jpg',
  },
  {
    id: 15,
    name: 'Sports',
    image_background:
      'https://media.rawg.io/media/games/62b/62b035add7205737540d66e082b85930.jpg',
  },
  {
    id: 10,
    name: 'Strategy',
    image_background:
      'https://media.rawg.io/media/games/e44/e445335e611b4ccf03af71fffcbd30a4.jpg',
  },
]

export const paginatedGenresByName: GenresPaginatedResponse = {
  count: genresByName.length,
  next: null,
  previous: null,
  results: genresByName,
}
