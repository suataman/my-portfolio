/** Front end, server and data as three panes in CSS 3D, with one request travelling between them. */
const LAYERS = [["MySQL", "Firebase"], ["Node.js", "REST API"], ["React", "Next.js"]];

export function StackScene() {
  return (
    <div data-reveal="in" className="stack" aria-hidden="true">
      <div className="stack-world">
        {LAYERS.map((names, i) => (
          <div key={names[0]} className="stack-pane" style={{ "--n": i } as React.CSSProperties}>
            {names.map((name) => (
              <span key={name}>{name}</span>
            ))}
          </div>
        ))}
        <span className="stack-request" />
      </div>
    </div>
  );
}
