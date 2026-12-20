export function PlatformSection({ eyebrow, title, children, action }) {
  return (
    <section className="platformSection">
      <div className="platformSectionHeader">
        <div>
          {eyebrow ? <span>{eyebrow}</span> : null}
          <h2>{title}</h2>
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function PlatformCard({ title, children, href }) {
  const content = (
    <>
      <strong>{title}</strong>
      <p>{children}</p>
    </>
  );

  if (href) {
    return <a className="platformCard" href={href}>{content}</a>;
  }

  return <article className="platformCard">{content}</article>;
}
