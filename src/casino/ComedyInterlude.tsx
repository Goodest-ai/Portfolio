import { useState } from 'react';
import './comedy-interlude.css';

const conversationTopics = {
  chess: {
    label: 'Chess',
    note: 'Patience, calculation, and the occasional elegant plan that the other person rudely refuses to cooperate with.',
    lines: [
      { setup: 'I’m thinking three moves ahead.', reply: 'One brilliant tactic. One devastating follow-up. One completely unrelated plan for dinner.' },
      { setup: 'I respect the chess clock.', reply: 'Finally, a device that can say “you’re overthinking this” with supporting evidence.' },
      { setup: 'I call this opening the Grandmaster Entrance.', reply: 'It’s regular chess, with the confidence of someone who brought a cape.' },
      { setup: 'A knight takes an unusual route to get somewhere.', reply: 'I respect that. I also went from civil engineering to quantitative research.' },
    ],
  },
  poker: {
    label: 'Poker',
    note: 'A good mix of probabilities, people, and decisions where you don’t get to know everything first.',
    lines: [
      { setup: 'My poker face deserves its own lighting budget.', reply: 'Very mysterious. Completely undone by the arrival of garlic bread.' },
      { setup: 'A group chat is basically a poker table.', reply: 'Everyone’s waiting for someone else to reveal their actual plans.' },
      { setup: 'Poker is all about reading the table.', reply: 'Which is why dinner menus are technically practice.' },
      { setup: 'I bring a lot to the table.', reply: 'Good company, excessive analysis, and a dramatic pause that absolutely did not need to be that long.' },
    ],
  },
  jokes: {
    label: 'Bad jokes',
    note: 'My kind of sitcom energy: Brooklyn Nine-Nine, How I Met Your Mother, and Modern Family. A room-wide sigh at my dad joke still counts as audience participation.',
    lines: [
      { setup: 'Why did the research notebook get invited back?', reply: 'It brought a lot to the table. Mostly tables.' },
      { setup: 'I tried to explain risk management at a party.', reply: 'The conversation diversified immediately.' },
      { setup: 'I added some mystery to this website.', reply: 'The navigation staged an intervention. After everything I’d done for its character arc.' },
      { setup: 'I don’t just go to parties.', reply: 'I provide unnecessary commentary and a surprisingly detailed review of the snack situation.' },
    ],
  },
} as const;

type ConversationTopic = keyof typeof conversationTopics;
const topicKeys = Object.keys(conversationTopics) as ConversationTopic[];

export default function ComedyInterlude() {
  const [topic, setTopic] = useState<ConversationTopic>('chess');
  const [lineIndices, setLineIndices] = useState<Record<ConversationTopic, number>>({ chess: 0, poker: 0, jokes: 0 });
  const selected = conversationTopics[topic];
  const line = selected.lines[lineIndices[topic]];
  const nextLine = () => setLineIndices((previous) => ({ ...previous, [topic]: (previous[topic] + 1) % selected.lines.length }));

  return (
    <section className="comedy-interlude" id="about" aria-labelledby="comedy-interlude-title">
      <div className="comedy-interlude-inner">
        <div className="comedy-interlude-intro">
          <p className="comedy-interlude-eyebrow">02 / PERSONAL FOOTNOTES</p>
          <h2 id="comedy-interlude-title">Good conversation.<br />{' '}<em>Questionable<br />{' '}punchlines.</em></h2>
          <p className="comedy-interlude-description">Pick a topic. I’ll supply the confidence.<br />{' '}Laughing is encouraged. Written feedback is brave.</p>
          <span className="comedy-interlude-margin-note" aria-hidden="true">a brief intermission<span>↗</span></span>
        </div>

        <div className="comedy-interlude-conversation">
          <p className="comedy-interlude-prompt" id="comedy-interlude-prompt">Pick a conversation starter.</p>
          <div className="comedy-interlude-topics" role="group" aria-labelledby="comedy-interlude-prompt">
            {topicKeys.map((key, index) => <button type="button" key={key} onClick={() => setTopic(key)} aria-pressed={topic === key}><span aria-hidden="true">0{index + 1}</span>{conversationTopics[key].label}</button>)}
          </div>
          <div className="comedy-interlude-response" role="status" aria-live="polite" aria-atomic="true">
            <div className="comedy-interlude-response-inner" key={`${topic}-${lineIndices[topic]}`}>
              <span className="comedy-interlude-quotation" aria-hidden="true">“</span>
              <p className="comedy-interlude-setup">{line.setup}</p>
              <p className="comedy-interlude-reply">{line.reply}</p>
            </div>
          </div>
          <div className="comedy-interlude-next"><button type="button" onClick={nextLine} aria-label={`Go on, then — another ${selected.label.toLowerCase()} conversation starter`}>Go on, then<span aria-hidden="true">↻</span></button><span>Best enjoyed in good company.</span></div>
          <p className="comedy-interlude-personal-note">{selected.note}</p>
        </div>
      </div>
    </section>
  );
}
