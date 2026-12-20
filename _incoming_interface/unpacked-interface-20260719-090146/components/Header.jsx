export default function Header({ eyebrow = 'Creative AI suite', title, action }) {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      {action ? <div className="topActions">{action}</div> : null}
    </header>
  );
}
