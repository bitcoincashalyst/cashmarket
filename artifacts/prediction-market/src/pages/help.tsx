import { useState } from "react";
import { HelpCircle, ChevronDown, ChevronUp, MessageSquarePlus } from "lucide-react";
import { Link } from "wouter";

const faqs: { q: string; a: string }[] = [
  {
    q: "What wallet do I need to use CashMarket?",
    a: "You need a WalletConnect-compatible Bitcoin Cash wallet. Paytaca (available as a browser extension and mobile app) is the recommended option. Make sure to switch your wallet to Chipnet (the BCH test network) before connecting.",
  },
  {
    q: "How do I get test BCH?",
    a: 'Click the \'Get test BCH \u2197\' link in the yellow banner at the top of any page. This opens the Chipnet faucet where you can request free test BCH. Note: test BCH has no real monetary value.',
  },
  {
    q: "What is Chipnet?",
    a: "Chipnet is the Bitcoin Cash test network (testnet). It mirrors mainnet functionality but all BCH on Chipnet is valueless. CashMarket uses Chipnet during its testing phase before a mainnet launch.",
  },
  {
    q: "How do I buy shares on a market?",
    a: "Open a market, select YES or NO, then choose how many shares to buy using the number input or the quick-pick buttons (1, 10, 50, 100, 500). Review the total cost in BCH and click Buy YES Shares or Buy NO Shares. Your wallet will prompt you to sign the transaction.",
  },
  {
    q: "What does the price per share mean?",
    a: "Each market has a fixed price per share set by the admin (e.g. 0.001 BCH = 100,000 sats). Your total cost is simply: shares \u00d7 price per share. This is shown live in the trade panel before you confirm.",
  },
  {
    q: "What do the YES% and NO% odds mean?",
    a: "The odds reflect the current pool sizes. If 75% of all funds wagered are on YES, the display shows YES 75% / NO 25%. These are not fixed odds \u2014 they update in real time as more people trade. They also reflect your implied payout multiplier.",
  },
  {
    q: "How does the payout work?",
    a: "When a market resolves, the full pool (YES + NO funds) is split among winners proportionally to their stake, after a 2% platform fee.\n\nFormula: Payout = (your stake \u00f7 total winning-side stake) \u00d7 total pool \u00d7 0.98\n\nExample: total pool = 1 BCH, you staked 0.1 BCH on YES, total YES pool = 0.4 BCH \u2192 you receive 0.245 BCH.",
  },
  {
    q: "When do I get paid out?",
    a: "Payouts happen automatically when the admin resolves a market. You can see the payout transaction hash in your portfolio. Funds arrive in your BCH wallet within the normal block confirmation time (usually under a minute on Chipnet).",
  },
  {
    q: "What if a market is cancelled?",
    a: "If a market is cancelled \u2014 for example because the event did not happen or the outcome was inconclusive \u2014 all participants receive a full refund of their original stake. No platform fee is charged on refunds.",
  },
  {
    q: "My position shows Pending \u2014 is that normal?",
    a: "Yes. After you sign and broadcast the transaction, your position is marked Pending until it receives a confirmation on the BCH blockchain. On Chipnet this usually takes 10\u201360 seconds. Refresh the Portfolio page if it does not update automatically.",
  },
  {
    q: "Can I sell my position before the market resolves?",
    a: "Not currently. Positions are locked in on-chain smart contracts until market resolution or cancellation. Secondary trading is a feature planned for a future release.",
  },
  {
    q: "Where can I suggest a new market?",
    a: "Click View new on the homepage or find the Request a market link. Fill in your question, category, and expiry date. The admin reviews all requests and publishes suitable ones.",
  },
  {
    q: "Is my data private?",
    a: "Your BCH address and transaction history are publicly visible on the blockchain. CashMarket does not collect personal information. Your address is the only identifier the platform stores.",
  },
  {
    q: "I found a bug. How do I report it?",
    a: "Please use the market request form to describe the issue, or reach out via the community channels linked in the footer. Include as much detail as possible: what you were doing, what you expected, and what happened instead.",
  },
];

export default function HelpPage() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <HelpCircle className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Help Center</h1>
      </div>
      <p className="text-muted-foreground mb-8">
        Frequently asked questions about CashMarket.
      </p>

      <div className="flex flex-col gap-2">
        {faqs.map((faq, i) => {
          const isOpen = open === i;
          return (
            <div key={i} className="border border-border rounded-xl overflow-hidden">
              <button
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-muted/20 transition-colors gap-4"
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className="font-medium text-sm leading-snug">{faq.q}</span>
                {isOpen
                  ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
                  : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
              </button>
              {isOpen && (
                <div className="px-5 pb-4 border-t border-border">
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line pt-3">{faq.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 p-5 rounded-xl border border-border bg-muted/20 flex items-start gap-4">
        <MessageSquarePlus className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-sm mb-1">Still have a question?</p>
          <p className="text-sm text-muted-foreground mb-3">
            {"Can't find what you're looking for? Submit a market request and include your question. We'll get back to you."}
          </p>
          <Link href="/create">
            <button className="text-sm text-primary hover:underline">Open request form &rarr;</button>
          </Link>
        </div>
      </div>
    </div>
  );
}
