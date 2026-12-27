import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  GraduationCap,
  Layers,
  ListChecks,
  ShieldCheck,
  Timer,
  Trophy,
} from "lucide-react";
import { SHOTS } from "./product-shots";

const GROUPS = [
  {
    id: "learners",
    variant: "paper",
    audience: "For learners",
    AudienceIcon: GraduationCap,
    title: "Everything you need to prepare with intent.",
    sub: "A calm workspace that turns a syllabus into a daily, measurable practice loop — without the noise.",
    cards: [
      {
        Icon: ClipboardCheck,
        title: "Practice studio",
        desc: "Topic-level practice with instant explanations and clean question navigation.",
      },
      {
        Icon: Layers,
        title: "Topic library",
        desc: "Quantitative, logical and verbal tracks broken into focused subtopics.",
      },
      {
        Icon: Building2,
        title: "Company sheets",
        desc: "Pattern-based preparation sets for TCS, Infosys, Accenture and more.",
      },
      {
        Icon: Timer,
        title: "Timed tests",
        desc: "Assessment conditions with a question navigator and auto-submit.",
      },
    ],
    stages: [
      {
        eyebrow: "01 · Practice studio",
        title: "Focused practice, question by question.",
        sub: "Every answer gets a clear explanation, and the session panel keeps your pace and accuracy in view.",
        steps: ["Open a subtopic", "Answer with instant feedback", "Review the explanation"],
        chips: ["Pick a subtopic", "Answer the set", "Read the explanation", "Move to the next"],
        shot: "practice",
      },
      {
        eyebrow: "02 · Topic library",
        title: "A structured path through the whole syllabus.",
        sub: "Each track breaks into subtopics, so you always know what is strong, what is left and what to open next.",
        steps: ["Choose a track", "Open a subtopic", "Track mastery"],
        chips: ["Choose a track", "Open a subtopic", "Start practice", "Check mastery"],
        shot: "topics",
      },
      {
        eyebrow: "03 · Company sheets",
        title: "Company-specific sets, organised around real patterns.",
        sub: "Work through curated sheets for the companies you are targeting, and see progress per set as you go.",
        steps: ["Pick a company", "Open its sheets", "Attempt the next set"],
        chips: ["Pick a company", "Open its sheets", "Attempt a set", "Review progress"],
        shot: "sheets",
      },
      {
        eyebrow: "04 · Timed tests & contests",
        title: "Sit it like the real assessment.",
        sub: "Take timed sets and weekly contests with a question navigator, then see your score, rank and percentile.",
        steps: ["Register for a contest", "Sit the timed test", "Check your percentile"],
        chips: ["Register", "Start timed test", "Submit", "See percentile"],
        shot: "contests",
      },
    ],
  },
  {
    id: "teams",
    variant: "surface",
    audience: "For placement cells",
    AudienceIcon: ShieldCheck,
    title: "Run your placement prep from one console.",
    sub: "Curriculum, question bank and contest operations with the same calm clarity your students see.",
    cards: [
      {
        Icon: ListChecks,
        title: "Question bank",
        desc: "Create, edit and organise topics, subtopics, questions and explanations.",
      },
      {
        Icon: Building2,
        title: "Company sheets",
        desc: "Publish company-specific preparation sets as patterns change.",
      },
      {
        Icon: Trophy,
        title: "Contests & analytics",
        desc: "Schedule contests, review participation and inspect results.",
      },
    ],
    stages: [
      {
        eyebrow: "01 · Admin console",
        title: "Maintain the curriculum without the clutter.",
        sub: "See the topic tree, subtopics and question bank at a glance, then add or adjust content right where it lives.",
        steps: ["Open the console", "Pick a topic", "Add or edit a question"],
        chips: ["Open console", "Pick a topic", "Add a subtopic", "Publish a question"],
        shot: "admin",
      },
      {
        eyebrow: "02 · Company sheets",
        title: "Curate company sets as patterns evolve.",
        sub: "Group questions into sheets that mirror each company's process, with progress visible for every set.",
        steps: ["Choose a company", "Curate the set", "Track completion"],
        chips: ["Choose a company", "Curate the set", "Publish", "Track completion"],
        shot: "sheets",
      },
      {
        eyebrow: "03 · Contests & results",
        title: "Run cohort contests and read the room.",
        sub: "Schedule timed contests, share registration windows and review participation, scores and percentiles.",
        steps: ["Schedule a contest", "Share registration", "Review results"],
        chips: ["Schedule contest", "Share registration", "Review participation", "Inspect results"],
        shot: "contests",
      },
    ],
  },
];

function FeatureGroup({ group }) {
  const AudienceIcon = group.AudienceIcon;
  return (
    <section id={group.id} className={`lb-group lb-group--${group.variant}`}>
      <div className="lb-group__head">
        <span className="lb-group__badge">
          <AudienceIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
          {group.audience}
        </span>
        <h2 className="lb-group__title">{group.title}</h2>
        <p className="lb-group__sub">{group.sub}</p>
      </div>

      <div className="lb-cards">
        {group.cards.map((card, index) => {
          const Icon = card.Icon;
          return (
            <article key={card.title} className="lb-fcard">
              <div className="lb-fcard__top">
                <span className="lb-fcard__icon">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
                </span>
                <span className="lb-fcard__index">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="lb-fcard__title">{card.title}</h3>
              <p className="lb-fcard__desc">{card.desc}</p>
            </article>
          );
        })}
      </div>

      <div className="lb-stages">
        {group.stages.map((stage) => {
          const Shot = SHOTS[stage.shot];
          return (
            <article key={stage.eyebrow} className="lb-stage">
              <div className="lb-stage__head">
                <p className="lb-eyebrow">{stage.eyebrow}</p>
                <h3 className="lb-stage__title">{stage.title}</h3>
                <p className="lb-stage__sub">{stage.sub}</p>
              </div>

              {stage.steps && (
                <ol
                  className="lb-stage__steps"
                  style={{ "--step-cols": stage.steps.length }}
                >
                  {stage.steps.map((step, index) => (
                    <li key={step}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <p>{step}</p>
                    </li>
                  ))}
                </ol>
              )}

              {stage.chips && (
                <div className="lb-stage__flow" aria-label="Flow">
                  {stage.chips.map((chip, index) => (
                    <span key={chip} className="lb-stage__flowitem">
                      <span className="lb-stage__chip">{chip}</span>
                      {index < stage.chips.length - 1 && (
                        <ArrowRight className="h-3 w-3" strokeWidth={1.8} />
                      )}
                    </span>
                  ))}
                </div>
              )}

              <div className="lb-stage__frame">
                <div className="lb-stage__shot">
                  {Shot ? <Shot /> : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function FeatureGroups() {
  return (
    <section className="lb-section" id="features">
      <div className="lb-container lb-groups">
        {GROUPS.map((group) => (
          <FeatureGroup key={group.id} group={group} />
        ))}
      </div>
    </section>
  );
}
