import {
  BookOpen,
  Building2,
  Check,
  ClipboardCheck,
  Target,
  Timer,
  Trophy,
} from "lucide-react";

const TRACKS = [
  {
    eyebrow: "Track 01 · Daily loop",
    title: "Practice compounds.",
    steps: [
      {
        Icon: Target,
        title: "Choose topic",
        desc: "Pick one subtopic to focus on today.",
      },
      {
        Icon: ClipboardCheck,
        title: "Answer set",
        desc: "Work through a short, focused question set.",
      },
      {
        Icon: BookOpen,
        title: "Review explanation",
        desc: "Understand the method, not just the answer.",
      },
      {
        Icon: Check,
        title: "Log session",
        desc: "Accuracy and streak update automatically.",
      },
    ],
  },
  {
    eyebrow: "Track 02 · Assessment loop",
    title: "Readiness shows.",
    steps: [
      {
        Icon: Building2,
        title: "Pick sheet or contest",
        desc: "Choose a company sheet or scheduled contest.",
      },
      {
        Icon: Timer,
        title: "Sit timed test",
        desc: "Attempt the set under real assessment conditions.",
      },
      {
        Icon: ClipboardCheck,
        title: "Submit & review",
        desc: "See score, solutions and time per question.",
      },
      {
        Icon: Trophy,
        title: "Update rank & mastery",
        desc: "Percentile, rank and topic mastery refresh.",
      },
    ],
  },
];

export default function NetworkBoard() {
  return (
    <section className="lb-section lb-section--surface" id="loop">
      <div className="lb-container">
        <div className="lb-heading">
          <p className="lb-eyebrow">The connected loop</p>
          <h2 className="lb-heading__title">
            Practice and assessment feed the same record.
          </h2>
          <p className="lb-heading__sub">
            Nothing sits in isolation. Every practice set, company sheet and
            contest updates the same progress curve.
          </p>
        </div>

        <div className="lb-board">
          {TRACKS.map((track) => (
            <div key={track.eyebrow} className="lb-board__track">
              <div className="lb-board__head">
                <span className="lb-board__eyebrow">{track.eyebrow}</span>
                <h3 className="lb-board__title">{track.title}</h3>
              </div>
              <ol className="lb-board__list">
                {track.steps.map((step, index) => {
                  const Icon = step.Icon;
                  return (
                    <li key={step.title} className="lb-net-row">
                      <span className="lb-net-row__index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="lb-net-row__icon">
                        <Icon className="h-4 w-4" strokeWidth={1.7} />
                      </span>
                      <span className="lb-net-row__text">
                        <span className="lb-net-row__title">{step.title}</span>
                        <span className="lb-net-row__desc">{step.desc}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>

        <p className="lb-board__caption">
          One continuous record — practice, tests and contests all feed the same
          progress curve.
        </p>
      </div>
    </section>
  );
}
