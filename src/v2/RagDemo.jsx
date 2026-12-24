import { useRef, useState } from 'react';
import { lastPage, questions } from './rag-data.js';
import useShown from './useShown.js';

const LOW = 0.42, HIGH = 0.82; // every score falls between these, so the bars use the full height

// What the chatbot's search finds for a question: one bar per passage of the document, with the closest five in yellow.
export default function RagDemo() {
  const [pick, setPick] = useState(0);
  const ref = useRef(null);
  const shown = useShown(ref);
  const { ask, scores, hits } = questions[pick];
  const found = new Set(hits.map(hit => hit.passage));
  const pages = [...new Set(hits.map(hit => hit.page))].sort((a, b) => a - b).join(', ');

  return (
    <div className="rag" ref={ref} data-shown={shown || undefined}>
      <div className="tabs" role="group" aria-label="Question">
        {questions.map(({ label }, i) => <button key={label} type="button" aria-pressed={pick === i} onClick={() => setPick(i)}>{label}</button>)}
      </div>
      <p className="rag-ask">{ask}</p>
      <div className="rag-bars" role="img" aria-label={`How closely each of ${scores.length} passages matches the question. The closest five are on pages ${pages}.`}>
        {scores.map((score, i) => <i key={i} data-found={found.has(i) || undefined} style={{ '--at': i, '--level': ((score - LOW) / (HIGH - LOW)).toFixed(3) }} />)}
      </div>
      <p className="rag-axis" aria-hidden="true"><span>Page 1</span><span>Page {lastPage}</span></p>
      <div aria-live="polite">
        <ol className="rag-found" key={pick}>
          {hits.slice(0, 3).map(({ passage, page, quote }) => <li key={passage}><b>Page {page}</b><q>{quote}</q></li>)}
        </ol>
      </div>
      <p className="demo-note">
        Each bar is a passage from my test document, Paul Graham’s essay “What I Worked On”. Taller means a closer match. The five in yellow go to LLaMA 3.1, which writes the answer, and the top three are quoted here. These are real search results, saved in advance.
      </p>
    </div>
  );
}
