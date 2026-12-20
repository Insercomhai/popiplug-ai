'use client';

import { useMemo, useState } from 'react';

const creators = [
  { id: 'ana', name: 'Ana Creator', handle: '@ana.popi', followers: '18.4k', specialty: 'AI Fashion', following: false },
  { id: 'leo', name: 'Leo Motion', handle: '@leo.motion', followers: '9.8k', specialty: 'AI Video', following: true },
  { id: 'maya', name: 'Maya Studio', handle: '@maya.studio', followers: '24.1k', specialty: 'Prompts', following: false }
];

const feedSeed = [
  { id: 'p1', author: creators[0], type: 'Imagem', title: 'Editorial de produto com Flux Kontext', likes: 348, comments: ['Luz excelente.', 'Qual prompt negativo usou?'], shares: 42, tags: ['Flux', 'Produto', 'Editorial'] },
  { id: 'p2', author: creators[1], type: 'Video', title: 'Camera control para campanha vertical', likes: 512, comments: ['Movimento muito limpo.', 'Funciona com personagem fixo?'], shares: 87, tags: ['Kling', 'Camera', 'Social'] },
  { id: 'p3', author: creators[2], type: 'Prompt', title: 'Template para avatar apresentador', likes: 221, comments: ['Salvei na biblioteca.', 'Boa estrutura.'], shares: 19, tags: ['Avatar', 'Prompt', 'Presenter'] }
];

const exploreItems = ['Tendencias', 'Imagem IA', 'Video IA', 'Avatares', 'Prompts', 'Marketplace'];

export default function CommunityHub() {
  const [tab, setTab] = useState('feed');
  const [posts, setPosts] = useState(feedSeed);
  const [people, setPeople] = useState(creators);
  const [commentDraft, setCommentDraft] = useState('');

  const activeProfile = people[0];
  const totalLikes = useMemo(() => posts.reduce((sum, post) => sum + post.likes, 0), [posts]);
  const totalShares = useMemo(() => posts.reduce((sum, post) => sum + post.shares, 0), [posts]);

  function likePost(id) {
    setPosts((current) => current.map((post) => post.id === id ? { ...post, likes: post.likes + 1 } : post));
  }

  function sharePost(id) {
    setPosts((current) => current.map((post) => post.id === id ? { ...post, shares: post.shares + 1 } : post));
  }

  function addComment(id) {
    const value = commentDraft.trim();
    if (!value) return;
    setPosts((current) => current.map((post) => post.id === id ? { ...post, comments: [value, ...post.comments] } : post));
    setCommentDraft('');
  }

  function toggleFollow(id) {
    setPeople((current) => current.map((person) => person.id === id ? { ...person, following: !person.following } : person));
  }

  return (
    <section className="communityHub">
      <div className="communityHero">
        <div>
          <span className="appEyebrow">Comunidade</span>
          <h1>Comunidade</h1>
          <p>Feed social do PopiPlug AI com curtidas, comentarios, compartilhamento, seguir criadores, perfil publico e exploracao.</p>
        </div>
        <div className="communityStats">
          <div><strong>{totalLikes}</strong><span>Curtidas</span></div>
          <div><strong>{totalShares}</strong><span>Compart.</span></div>
          <div><strong>{people.length}</strong><span>Criadores</span></div>
        </div>
      </div>

      <div className="communityTabs">
        {['feed', 'explore', 'profile'].map((item) => (
          <button className={tab === item ? 'isActive' : ''} type="button" key={item} onClick={() => setTab(item)}>
            {item === 'feed' ? 'Feed' : item === 'explore' ? 'Explorar' : 'Perfil publico'}
          </button>
        ))}
      </div>

      {tab === 'feed' ? (
        <div className="communityGrid">
          <main className="communityFeed">
            {posts.map((post) => (
              <article className="communityPost" key={post.id}>
                <div className={`communityMedia ${post.type.toLowerCase()}`}>
                  <span>{post.type}</span>
                </div>
                <header>
                  <div>
                    <strong>{post.author.name}</strong>
                    <span>{post.author.handle} · {post.author.specialty}</span>
                  </div>
                  <button type="button" onClick={() => toggleFollow(post.author.id)}>
                    {people.find((person) => person.id === post.author.id)?.following ? 'Seguindo' : 'Seguir'}
                  </button>
                </header>
                <h2>{post.title}</h2>
                <div className="communityTags">{post.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                <div className="communityActions">
                  <button type="button" onClick={() => likePost(post.id)}>Curtir · {post.likes}</button>
                  <button type="button" onClick={() => sharePost(post.id)}>Compartilhar · {post.shares}</button>
                </div>
                <div className="communityComments">
                  <div className="communityCommentBox">
                    <input value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Adicionar comentario..." />
                    <button type="button" onClick={() => addComment(post.id)}>Comentar</button>
                  </div>
                  {post.comments.map((comment) => <p key={comment}>{comment}</p>)}
                </div>
              </article>
            ))}
          </main>

          <aside className="communityPanel">
            <h2>Criadores para seguir</h2>
            {people.map((person) => (
              <div className="creatorRow" key={person.id}>
                <div><strong>{person.name}</strong><span>{person.handle} · {person.followers}</span></div>
                <button type="button" onClick={() => toggleFollow(person.id)}>{person.following ? 'Seguindo' : 'Seguir'}</button>
              </div>
            ))}
          </aside>
        </div>
      ) : null}

      {tab === 'explore' ? (
        <div className="communityExplore">
          {exploreItems.map((item) => (
            <article key={item}>
              <span>{item}</span>
              <strong>Explorar {item}</strong>
              <p>Descubra criacoes, modelos, prompts e assets relacionados.</p>
            </article>
          ))}
        </div>
      ) : null}

      {tab === 'profile' ? (
        <div className="publicProfile">
          <div className="publicProfileHeader">
            <div className="publicAvatar">{activeProfile.name.slice(0, 1)}</div>
            <div>
              <h2>{activeProfile.name}</h2>
              <p>{activeProfile.handle} · {activeProfile.specialty}</p>
            </div>
            <button type="button" onClick={() => toggleFollow(activeProfile.id)}>{people[0].following ? 'Seguindo' : 'Seguir'}</button>
          </div>
          <div className="publicProfileStats">
            <div><strong>{activeProfile.followers}</strong><span>Seguidores</span></div>
            <div><strong>{posts.filter((post) => post.author.id === activeProfile.id).length}</strong><span>Posts</span></div>
            <div><strong>{totalLikes}</strong><span>Impacto</span></div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
