import React from "react";
import { Link } from "react-router";
import LegalPage from "../SharedComponents/LegalPage";

const sections = [
  ["1. Welcome and agreement", <>These terms are an agreement between you and Learn&Share, a campus platform where students teach what they know and learn from each other using skill credits. By creating an account or using Learn&Share, you agree to these terms and our <Link to="/privacyPolicy">Privacy Policy</Link>. If you disagree, please do not use the service.</>],
  ["2. Who can join", <>Learn&Share is for university students. You must be at least 18, or have your parent or guardian’s permission where the law requires it. You must give true information, including a valid student email.</>],
  ["3. Your account", <ul><li>Keep your password private. You’re responsible for activity on your account.</li><li>One person, one account. Don’t share or sell accounts.</li><li>Tell us right away if you think someone else has accessed it.</li></ul>],
  ["4. Skill credits", <>Credits are how Learn&Share works: you earn them by teaching and spend them to learn. Credits have no cash value, can’t be bought, sold, withdrawn or transferred outside the platform, and may be adjusted if we find an error or misuse. We may change how credits are earned or spent, and we’ll tell you before it affects your balance.</>],
  ["5. Sessions between students", <>Sessions are agreed directly between you and another student. Learn&Share helps you find, request and schedule them, but we don’t employ teachers, supervise sessions or guarantee the quality, accuracy or outcome of what is taught. Teach only what you know well, and be on time. If you need to cancel, do it early though the app.</>],
  ["6. Community rules", <>Please don’t:<ul><li>harass, threaten, discriminate against or pressure anyone</li><li>offer or ask for academic dishonesty, such as completing assignments or exam answers</li><li>take payments or favors outside the credit system</li><li>post false, harmful, illegal or copyrighted content you have no right to share</li><li>impersonate others, spam, or misuse ratings and reviews</li></ul></>],
  ["7. Ratings and content you post", <>Reviews should be honest and respectful. You keep ownership of what you post. You give Learn&Share a limited license to display it on the platform so the service works, such as showing your profile and ratings to other students. You can delete your content at any time, apart from reviews others have already relied on, which we may keep without your name.</>],
  ["8. Staying safe", <>Meet in public campus spaces or use online sessions. Don’t share passwords, financial details or other private information. If something feels wrong, end the session and report it at privacy@learn&share.example.</>],
  ["9. Suspension and ending your account", <>You can delete your account whenever you like. We may warn, suspend or remove accounts that break these terms or put others at risk. Where possible we’ll explain why.</>],
  ["10. Our responsibility", <>Learn&Share is provided “as is”. We work to keep it running and secure, but we can’t promise it will always be available or error-free. To the extent the law allows, we aren’t responsible for what happens in sessions between students, or for indirect losses from using the platform. Nothing here limits rights that the law says can’t be limited.</>],
  ["11. Changes to these terms", <>We may update these terms as the platform grows. When we make important changes, we’ll notify you in the app or by email. Continuing to use Learn&Share after that means you accept them.</>],
  ["12. Governing law", <>These terms are governed by the laws of Bangladesh, and the courts of Dhaka have jurisdiction, unless the law says otherwise. Questions? See <Link to="/contactUs">Contact us</Link>.</>],
];

const TermsAndConditions = () => {
  return (
    <LegalPage
      label="Legal Information"
      title="Terms of Service"
      subtitle="The simple rules for swapping skills safely and fairly."
      intro="Be a student, be kind, be honest. Credits are for swapping skills, not cash. Meet safely. We're a platform that connects you, not a tutoring company."
      effective="August 13, 2026"
      updated="November 13, 2026"
      sections={sections}
    />
  );
};

export default TermsAndConditions;
