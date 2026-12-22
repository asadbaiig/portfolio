// Hover label that rolls letter by letter: the visible copy slides up while a
// duplicate rises from below. Screen readers get the plain text once.
export default function RollText({ children }) {
  const text = String(children);
  const letters = [...text].map((ch, i) => (
    <span key={i} style={{ '--i': i }}>{ch === ' ' ? ' ' : ch}</span>
  ));
  return (
    <span className="roll">
      <span className="sr-only">{text}</span>
      <span className="roll-track" aria-hidden="true">
        <span className="roll-row">{letters}</span>
        <span className="roll-row">{letters}</span>
      </span>
    </span>
  );
}
