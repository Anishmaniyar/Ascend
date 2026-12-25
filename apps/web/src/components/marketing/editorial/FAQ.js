"use client";

import { useState } from "react";
import Reveal from "./Reveal";
import { ChevronDownIcon } from "@/components/ui/icons";

const FAQS = [
  {
    q: "What is Ascend?",
    a: "Ascend is an aptitude preparation platform designed to help students prepare for placement assessments through structured practice, assessments, company-specific preparation, and performance tracking.",
  },
  {
    q: "Which aptitude topics are available on Ascend?",
    a: "Ascend covers major placement aptitude areas, including Quantitative Aptitude, Logical Reasoning, and Verbal Ability, organized into individual topics and subtopics.",
  },
  {
    q: "Can I practice questions based on difficulty?",
    a: "Yes. Where supported, students can organize their practice around different difficulty levels and focus on improving specific topics.",
  },
  {
    q: "What is the difference between practice and timed tests?",
    a: "Practice is designed for learning and improving individual skills. Timed tests simulate assessment conditions and help evaluate performance under time constraints.",
  },
  {
    q: "Can I prepare for specific companies?",
    a: "Ascend provides company-specific preparation material and question collections to help students focus on placement assessments relevant to different companies.",
  },
  {
    q: "Can I track my performance?",
    a: "Yes. Ascend provides performance information such as practice history, accuracy, progress, and other available learning statistics.",
  },
  {
    q: "How do leaderboards and contests work?",
    a: "Students can participate in supported contests, earn rewards through eligible activities, and compare their rankings with other learners through the leaderboard.",
  },
  {
    q: "Is Ascend free to use?",
    a: "Ascend is currently available to students through the platform. There is no published paid pricing plan in the product today; if the availability model changes, it will be reflected here.",
  },
  {
    q: "Do I need to create an account?",
    a: "Yes. Ascend uses secure email and password sign-in. Signing in keeps your practice, progress, and history in one place.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState(0);

  return (
    <section
      id="faq"
      className="bg-canvas px-5 pb-28 pt-8 sm:px-8 sm:pb-36 sm:pt-10"
    >
      <div className="mx-auto max-w-[760px]">
        <Reveal>
          <div className="text-center">
            <p className="text-[11px] uppercase tracking-[0.14em] text-faint">
              FAQ
            </p>
            <h2 className="landing-title mt-4">
              Frequently asked questions
              <span className="tone-line">Everything you need to know.</span>
            </h2>
            <p className="landing-sub mx-auto mt-5 max-w-[500px] text-center">
              A few things worth knowing before you start practising with
              Ascend.
            </p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="mt-14 border-t border-mist sm:mt-16">
            {FAQS.map((item, index) => {
              const isOpen = open === index;
              return (
                <div key={item.q} className="border-b border-mist">
                  <button
                    type="button"
                    id={`faq-button-${index}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    onClick={() => setOpen(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-ink transition-colors hover:text-slate focus-visible:outline-2 focus-visible:outline-offset-2 sm:py-6"
                  >
                    <span className="font-sans text-[15px] font-medium leading-[1.45] tracking-[-0.01em] sm:text-[16px]">
                      {item.q}
                    </span>
                    <ChevronDownIcon
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <div
                    id={`faq-panel-${index}`}
                    role="region"
                    aria-labelledby={`faq-button-${index}`}
                    aria-hidden={!isOpen}
                    className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[62ch] pb-6 pr-8 font-sans text-[14px] leading-[1.75] text-muted-foreground sm:pb-7">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
