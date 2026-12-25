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
    <section id="faq" className="bg-surface px-4 sm:px-6 md:px-8 pb-20 sm:pb-24">
      <div className="mx-auto max-w-[780px]">
        <Reveal>
          <h2
            className="editorial-heading text-center text-ink"
            style={{ fontSize: "clamp(30px, 4vw, 38px)", lineHeight: "42px" }}
          >
            Frequently asked questions
            <span className="tone-line"></span>
          </h2>
        </Reveal>
        <Reveal delay={100}>
          <p className="mx-auto mt-4 max-w-[520px] text-center font-sans text-[15px] leading-[24px] text-muted-foreground">
            Everything you need to know before getting started with Ascend.
          </p>
        </Reveal>

        <Reveal delay={160}>
          <div className="mt-10 rounded-xl border border-mist overflow-hidden">
            {FAQS.map((item, index) => {
              const isOpen = open === index;
              return (
                <div key={item.q} className="border-b border-mist last:border-b-0">
                  <button
                    type="button"
                    id={`faq-button-${index}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    onClick={() => setOpen(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-6 text-left text-ink transition-colors hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span className="font-sans text-[14px] font-semibold leading-[1.4]">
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
                    <div className="overflow-hidden px-5 pb-5">
                      <p className="font-sans text-[13px] leading-[1.7] text-muted-foreground">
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
