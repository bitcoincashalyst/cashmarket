import { Scale } from "lucide-react";

const sections = [
  {
    title: "1. Acceptance of Terms",
    body: `By accessing or using CashMarket ("the Platform"), you agree to be bound by these Terms of Use. If you do not agree, do not use the Platform.

CashMarket is currently operating on the Bitcoin Cash Chipnet test network. All BCH displayed on the Platform has no real monetary value. These terms govern use of the test deployment and will be updated prior to any mainnet launch.`,
  },
  {
    title: "2. Eligibility",
    body: `You must be at least 18 years of age to use the Platform. By using the Platform you represent that you meet this requirement and that your use does not violate any laws applicable in your jurisdiction.

Prediction markets are regulated differently across jurisdictions. You are solely responsible for determining whether your participation complies with your local laws.`,
  },
  {
    title: "3. How the Platform Works",
    body: `CashMarket is a non-custodial prediction market. Your funds are locked in CashScript smart contracts on the Bitcoin Cash blockchain. The Platform facilitates the creation and resolution of markets; it does not hold your private keys or control your funds outside of the smart contract settlement logic.

All market resolutions are admin-decided based on publicly verifiable outcomes. Resolution criteria are stated on each market page. You agree that the admin's determination of the outcome is final.`,
  },
  {
    title: "4. Fees",
    body: `A 2% fee is deducted from the gross payout pool when a market is resolved. This fee is not charged on entry or on refunds for cancelled markets. The fee is used to maintain platform infrastructure and operations.`,
  },
  {
    title: "5. No Financial Advice",
    body: `Nothing on the Platform constitutes financial, investment, or legal advice. All markets are for informational and entertainment purposes. Past odds or outcomes are not indicative of future results. Participate only with funds you are prepared to lose entirely.`,
  },
  {
    title: "6. Prohibited Conduct",
    body: `You agree not to:
• Use the Platform for any illegal purpose.
• Attempt to manipulate market odds or outcomes through wash trading or coordinated activity.
• Exploit bugs, vulnerabilities, or unintended behaviour in the Platform or smart contracts.
• Reverse-engineer or interfere with the Platform's infrastructure.
• Create markets or positions using false or fabricated identities.

Violations may result in permanent exclusion from the Platform.`,
  },
  {
    title: "7. Risks",
    body: `Blockchain transactions are irreversible. If you send BCH to an incorrect contract address or make an error in a transaction, those funds cannot be recovered. Smart contracts may contain bugs. The Platform is provided "as is" without warranty of any kind.

Market resolution depends on the availability of clear real-world outcome data. In ambiguous cases, the admin may cancel the market and issue full refunds.`,
  },
  {
    title: "8. Intellectual Property",
    body: `All Platform content, branding, and code not otherwise attributed is the intellectual property of CashMarket. You may not reproduce, redistribute, or create derivative works without prior written consent.`,
  },
  {
    title: "9. Limitation of Liability",
    body: `To the maximum extent permitted by law, CashMarket and its operators are not liable for any direct, indirect, incidental, or consequential damages arising from your use of the Platform, including but not limited to loss of funds, loss of data, or loss of profits.`,
  },
  {
    title: "10. Changes to Terms",
    body: `These Terms may be updated at any time. Continued use of the Platform after changes are posted constitutes acceptance of the revised Terms. We will notify users of material changes via the Platform's announcement banner.`,
  },
  {
    title: "11. Governing Law",
    body: `These Terms are governed by the laws of the jurisdiction in which the Platform operators are incorporated, without regard to conflict-of-law provisions. Any disputes will be resolved through binding arbitration unless otherwise required by applicable law.`,
  },
];

export default function TermsPage() {
  return (
    <div className="px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <Scale className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Terms of Use</h1>
      </div>
      <p className="text-sm text-muted-foreground mb-8">
        Last updated: April 2026. Please read these terms carefully before using CashMarket.
      </p>

      <div className="flex flex-col gap-7">
        {sections.map((s) => (
          <div key={s.title}>
            <h2 className="font-semibold text-base mb-2">{s.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{s.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 p-4 rounded-xl border border-border bg-muted/20 text-sm text-muted-foreground">
        Questions about these terms? Visit the{" "}
        <a href="/help" className="text-primary hover:underline">Help Center</a>{" "}
        or contact us via the market request form.
      </div>
    </div>
  );
}
