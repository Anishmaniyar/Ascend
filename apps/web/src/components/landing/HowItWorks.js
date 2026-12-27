import { Target, ClipboardCheck, TrendingUp } from "lucide-react";

const STEPS = [
  {
    Icon: Target,
    title: "Choose a focus",
    desc: "Pick a topic or a company sheet and see exactly what to work on next based on your accuracy.",
  },
  {
    Icon: ClipboardCheck,
    title: "Practise or test",
    desc: "Answer with instant feedback in practice, or sit a timed test under real assessment conditions.",
  },
  {
    Icon: TrendingUp,
    title: "Track the curve",
    desc: "Accuracy, streaks and topic mastery update after every session so progress is always visible.",
  },
];

export default function HowItWorks() {
  return (
    <section className="lb-section lb-section--surface" id="how-it-works">
      <div className="lb-container">
        <div className="lb-heading">
          <p className="lb-eyebrow">How it works</p>
          <h2 className="lb-heading__title">
            A simple loop that turns effort into progress.
          </h2>
          <p className="lb-heading__sub">
            Ascend keeps the next step obvious: focus on one topic, answer real
            questions, then let your record show what changed.
          </p>
        </div>

        <div className="lb-steps">
          {STEPS.map((step, index) => {
            const Icon = step.Icon;
            return (
              <article key={step.title} className="lb-step">
                <span className="lb-step__index">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="lb-step__icon">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
                </span>
                <h3 className="lb-step__title">{step.title}</h3>
                <p className="lb-step__desc">{step.desc}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
