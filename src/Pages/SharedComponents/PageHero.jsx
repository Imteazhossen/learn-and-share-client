import React from "react";

/**
 * Dark grid hero used on Contact Us, Terms and Privacy pages.
 * `compact` = the shorter version used on the legal pages.
 */
const PageHero = ({ eyebrow, title, subtitle, compact = false, children }) => {
  return (
    <div className="bg-black">
    <header
      className={`flex flex-col items-center justify-start bg-[#080513] bg-[linear-gradient(#ffffff0d_1px,transparent_1px),linear-gradient(90deg,#ffffff0d_1px,transparent_1px)] bg-[size:35px_35px] px-5 pb-5 text-center text-white ${
        compact
          ? "h-[135px] pt-[22px] max-[700px]:h-[145px]"
          : "h-[220px] pt-[14px] max-[700px]:h-[200px]"
      }`}
    >
      <span className="mb-1.5 text-[9px] text-[#3285ff] before:mr-[7px] before:inline-block before:h-px before:w-5 before:bg-[#3285ff] before:align-middle">
        {eyebrow}
      </span>

      <h1
        className={`font-display font-extrabold leading-none ${
          compact
            ? "mb-[7px] mt-0.5 text-[27px] max-[700px]:text-[29px]"
            : "mb-4 mt-0.5 text-[43px] max-[700px]:text-[39px]"
        }`}
      >
        {title}
      </h1>

      <p
        className={`m-0 text-[#d4d4dc] max-[700px]:text-sm ${
          compact ? "text-[10px]" : "text-[17px]"
        }`}
      >
        {subtitle}
      </p>

      {children}
    </header>
    </div>
  );
};

export default PageHero;
