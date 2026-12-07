import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import PageHero from "./PageHero";

/**
 * Layout shared by Terms & Conditions and Privacy Policy:
 * hero + sticky table of contents + scrollable sections.
 *
 * sections = [ [heading, <JSX body/>], ... ]
 */
const LegalPage = ({
  label,
  title,
  subtitle,
  intro,
  effective,
  updated,
  sections,
}) => {
  const [active, setActive] = useState(0);

  // Highlight the table-of-contents item for the section currently in view
  useEffect(() => {
    const handler = () => {
      let current = 0;
      sections.forEach((_, i) => {
        const el = document.getElementById(`legal-${i}`);
        if (el && el.getBoundingClientRect().top < 180) current = i;
      });
      setActive(current);
    };
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, [sections]);

  const go = (i) =>
    document
      .getElementById(`legal-${i}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <main className="min-h-screen w-full border-x-[3px] border-[#078cff]">
      <PageHero eyebrow={label} title={title} subtitle={subtitle} compact>
        <div className="mt-2.5 flex flex-col gap-0.5 text-[7px] text-[#e0dfeb]">
          <span>Effective Date: {effective}</span>
          <span>Last Updated: {updated}</span>
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-[1200px] grid-cols-[26%_1fr] items-start gap-[35px] px-[4.2%] pb-[45px] pt-[30px] max-[700px]:grid-cols-1 max-[700px]:gap-5 max-[700px]:px-[18px] max-[700px]:pb-10 max-[700px]:pt-6 max-[440px]:px-3 max-[440px]:pb-[35px] max-[440px]:pt-[18px]">
        {/* Table of contents */}
        <aside className="sticky top-24 pt-0.5 max-[700px]:relative max-[700px]:top-auto max-[700px]:rounded-lg max-[700px]:border max-[700px]:border-[#e6e9ef] max-[700px]:p-3">
          <div className="mb-[9px] text-[10px] text-[#141820]">
            Table of Content
          </div>
          <nav className="flex flex-col gap-0.5 max-[700px]:grid max-[700px]:grid-cols-2 max-[700px]:gap-[3px] max-[440px]:grid-cols-1">
            {sections.map(([heading], i) => (
              <button
                key={heading}
                onClick={() => go(i)}
                className={`cursor-pointer border-l-2 bg-transparent px-[7px] py-[5px] text-left text-[9px] leading-[1.3] hover:text-[#0759ed] max-[700px]:text-[10px] ${
                  active === i
                    ? "border-[#176aff] text-[#0759ed]"
                    : "border-transparent text-[#343943]"
                }`}
              >
                {heading}
              </button>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <motion.article
          className="text-[9px] leading-[1.45] text-[#343943] max-[700px]:text-[11px] max-[440px]:text-[10px]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <p className="mb-2">{intro}</p>

          {sections.map(([heading, body], i) => (
            <section
              id={`legal-${i}`}
              key={heading}
              className="mb-[9px] scroll-mt-24 [&_a]:text-[#176aff] [&_a]:underline [&_li]:my-px [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-[17px]"
            >
              <h2 className="mb-[5px] text-[11px] font-bold leading-[1.3] text-[#171a20] max-[700px]:text-[13px] max-[440px]:text-xs">
                {heading}
              </h2>
              <div>{body}</div>
            </section>
          ))}
        </motion.article>
      </div>
    </main>
  );
};

export default LegalPage;
