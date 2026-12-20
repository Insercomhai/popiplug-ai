/* 8 posts reais da comunidade, extraidos de
   C:\app\popiplug-ai\reference\popiplug-production\nuxt-data.json.
   O CDN proprio (image.cdn2.popiplug.me) esta sem DNS; os mesmos UUIDs
   existem no CDN SeaArt, por isso as imagens estao em
   /public/_ref-assets/post-<id>.webp. */

export const posts = [
  {
    id: 'd8q8iq5e878c73ckj9pg',
    title: 'A pink-haired anime girl wearing cardboard armor and a smiling kitten holding a sign',
    kind: 'Imagem',
    ratio: '9:16',
    tone: 'magenta',
    image: '/_ref-assets/post-d8q8iq5e878c73ckj9pg.webp',
    likes: 1284,
    tasks: 42
  },
  {
    id: 'd8dohbde878c73bhb820',
    title: 'Cute anime-style orange soda advertisement poster',
    kind: 'Imagem',
    ratio: '9:16',
    tone: 'amber',
    image: '/_ref-assets/post-d8dohbde878c73bhb820.webp',
    likes: 962,
    tasks: 31
  },
  {
    id: 'd8vgg95e878c73931e50',
    title: 'Anime-style poster of a blonde schoolgirl in pink holding a smartphone',
    kind: 'Video',
    ratio: '9:16',
    tone: 'violet',
    image: '/_ref-assets/post-d8vgg95e878c73931e50.webp',
    likes: 2140,
    tasks: 88
  },
  {
    id: 'd964365e878c73b4jgo0',
    title: 'JoJo-style anime hero punching through a brick wall in a dynamic urban scene',
    kind: 'Imagem',
    ratio: '9:16',
    tone: 'indigo',
    image: '/_ref-assets/post-d964365e878c73b4jgo0.webp',
    likes: 3075,
    tasks: 126
  },
  {
    id: 'd964bj5e878c73953uvg',
    title: 'Anime girl and startled cat bursting through a wall in a chaotic kitchen scene',
    kind: 'Video',
    ratio: '9:16',
    tone: 'cyan',
    image: '/_ref-assets/post-d964bj5e878c73953uvg.webp',
    likes: 1756,
    tasks: 64
  },
  {
    id: 'd79fgtte878c7382766g',
    title: 'Surreal black-and-white portrait of an astronaut surrounded by floating fish',
    kind: 'Imagem',
    ratio: '9:16',
    tone: 'gray',
    image: '/_ref-assets/post-d79fgtte878c7382766g.webp',
    likes: 848,
    tasks: 27
  },
  {
    id: 'd11h10de878c7390n9p0',
    title: 'A vintage-dressed woman holding a chocolate bar near the Eiffel Tower at sunset',
    kind: 'Imagem',
    ratio: '9:16',
    tone: 'gold',
    image: '/_ref-assets/post-d11h10de878c7390n9p0.webp',
    likes: 1492,
    tasks: 55
  },
  {
    id: 'd7oqn3de878c73bfac20',
    title: 'popiplug Film Edit 4.0 model poster',
    kind: 'Video',
    ratio: '16:9',
    tone: 'emerald',
    image: '/_ref-assets/post-d7oqn3de878c73bfac20.webp',
    likes: 1031,
    tasks: 38
  }
];

export function getPost(id) {
  return posts.find((post) => post.id === id) || null;
}
