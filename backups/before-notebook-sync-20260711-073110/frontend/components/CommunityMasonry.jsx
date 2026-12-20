'use client';

const items = [
{
title: 'Guerreiro Futurista',
image: 'https://picsum.photos/400/600?1',
likes: 245
},
{
title: 'Cidade Cyberpunk',
image: 'https://picsum.photos/400/500?2',
likes: 312
},
{
title: 'Avatar Feminino IA',
image: 'https://picsum.photos/400/700?3',
likes: 189
},
{
title: 'Dragão de Cristal',
image: 'https://picsum.photos/400/550?4',
likes: 421
},
{
title: 'Robô Gigante',
image: 'https://picsum.photos/400/650?5',
likes: 167
},
{
title: 'Mundo Fantasia',
image: 'https://picsum.photos/400/750?6',
likes: 530
}
];

export default function CommunityMasonry() {
return ( <section className="communityFeed"> <div className="feedHeader"> <h2>🌎 Comunidade POPIPLUG</h2> <p>Criações em destaque da comunidade.</p> </div>
  <div className="masonryGrid">
    {items.map((item) => (
      <article key={item.title} className="feedCard">
        <img src={item.image} alt={item.title} />
        <div className="feedCardBody">
          <h3>{item.title}</h3>
          <span>❤️ {item.likes}</span>
        </div>
      </article>
    ))}
  </div>
</section>


);
}
