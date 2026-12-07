import React from "react";
import LegalPage from "../SharedComponents/LegalPage";

const sections = [
  ["1. Who we are", <>Learn&Share is the controller of your personal data. We aim to follow Bangladesh’s Personal Data Protection Ordinance, 2025 and its amendments, which treat people as the owners of their personal data. Contact: <a href="mailto:privacy@learn&share.example">privacy@learn&share.example</a>.</>],
  ["2. What we collect", <>We collect details such as:<ul><li><b>Account details:</b> name, student email, password (stored securely), university and department.</li><li><b>Profile content:</b> skills you teach and want to learn, bio, availability, photo (optional).</li><li><b>Activity:</b> session requests, schedules, credit transactions, ratings and messages about sessions.</li><li><b>Technical data:</b> device type, browser, IP address and basic usage logs.</li></ul>Please don’t add sensitive details such as health, religion or financial information to your profile. We don’t need them.</>],
  ["3. How we use your data", <>We use your account and profile data to:<ul><li>Create your account and verify you’re a student</li><li>Match you with teachers and learners, and schedule sessions</li><li>Keep your profile visible to others</li><li>Send notifications about requests, confirmations and changes</li><li>Keep the community safe and prevent abuse</li><li>Improve the product using aggregated, non-identifying statistics</li></ul></>],
  ["4. Why we’re allowed to", <>We process data to provide the service you asked for, with your consent where needed (for example optional photos or marketing emails, which you can withdraw anytime), to keep Learn&Share safe, and to meet legal duties.</>],
  ["5. Who sees your information", <>Other students see your name, photo, skills, ratings and availability. We don’t show your email or phone number unless you choose to. We share limited data with service providers that host and run the platform (cloud hosting, database, email), who may only use it for us. We don’t sell your data and we don’t show third-party ads. We may disclose data when the law requires it.</>],
  ["6. Where it’s stored", <>Data may be stored on secure cloud servers, some outside Bangladesh. When that happens we use providers with strong safeguards, in line with the conditions in Bangladesh’s data protection law.</>],
  ["7. How long we keep it", <>We keep your data while your account is active. If you delete your account, we delete or anonymize your personal data within a reasonable time, keeping only what the law or safety investigations require.</>],
  ["8. Your rights", <>You can ask us to:<ul><li>show you the data we hold about you</li><li>correct anything wrong or out of date</li><li>delete your data or close your account</li><li>give you a copy of your data</li><li>stop certain uses, or withdraw your consent</li></ul>Email: privacy@learn&share.example and we’ll respond within 30 days. You can also complain to the relevant data protection authority in Bangladesh.</>],
  ["9. Keeping it secure", <>We use encryption in transit, access controls and regular reviews. No system is perfectly secure, so use a strong, unique password. If a breach puts your data at risk, we’ll tell you and the authorities as the law requires.</>],
  ["10. Cookies", <>We use essential cookies to keep you logged in and remember settings. Optional analytics cookies are used only with your permission.</>],
  ["11. Age and changes", <>Learn&Share is not for under-18s unless a guardian has agreed where the law requires it. If we change this policy in a meaningful way, we’ll tell you before it takes effect.</>],
];

const PrivacyPolicy = () => {
  return (
    <LegalPage
      label="Legal Information"
      title="Privacy Policy"
      subtitle="What we collect, why we collect it, and the control you keep."
      intro="We collect only what we need to run Learn&Share. We never sell your data. You can see, fix, download or delete your information whenever you want."
      effective="August 13, 2026"
      updated="November 13, 2026"
      sections={sections}
    />
  );
};

export default PrivacyPolicy;
