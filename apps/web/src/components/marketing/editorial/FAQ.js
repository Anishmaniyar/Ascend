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
    a: "Yes. Ascend uses Google sign-in, so you can create your account in one click with no password to remember. Signing in keeps your practice, progress, and history in one place.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="bg-canvas px-4 pb-24 pt-24 sm:px-6 md:pb-32 md:pt-32">
      <div className="mx-auto max-w-[780px]">
        <Reveal>
          <h2
            className="editorial-heading text-center text-graphite"
            style={{ fontSize: "clamp(30px, 4vw, 38px)", lineHeight: "42px" }}
          >
            Frequently asked questions
          </h2>
        </Reveal>
        <Reveal delay={100}>
          <p className="mx-auto mt-4 max-w-[520px] text-center font-inter text-[15px] leading-[24px] text-steel">
            Everything you need to know before getting started with Ascend.
          </p>
        </Reveal>

        <Reveal delay={160}>
          <div className="mt-10 border-y border-mist">
            {FAQS.map((item, index) => {
              const isOpen = open === index;
              return (
                <div key={item.q} className="border-b border-mist last:border-b-0">
                  <h3>
                    <button
                      type="button"
                      id={`faq-button-${index}`}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${index}`}
                      onClick={() => setOpen(isOpen ? -1 : index)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left"
                    >
                      <span className="font-inter text-[14px] font-medium leading-[1.4] text-graphite">
                        {item.q}
                      </span>
                      <ChevronDownIcon
                        className={`h-4 w-4 shrink-0 text-slate transition-transform duration-300 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </h3>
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
                      <p className="pb-5 pr-8 font-inter text-[13px] leading-[1.7] text-steel">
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
