import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FileText, ArrowLeft, CheckCircle, Lightbulb, Clock, Shield } from "lucide-react";
import { Link } from "wouter";

const CATEGORIES = ["Crypto Price", "Bitcoin", "DeFi", "Regulation", "Development", "Sports", "Politics", "Other"];

const requestSchema = z.object({
  title: z.string().min(10, "Question must be at least 10 characters").max(200),
  description: z.string().min(20, "Add context (min 20 chars)"),
  category: z.string().min(1, "Select a category"),
  resolutionCriteria: z.string().min(20, "Describe how this should resolve"),
  expiresAt: z.string().min(1, "Suggest a resolution date"),
  requesterAddress: z.string().min(10, "Enter your BCH wallet address"),
  suggestedYesOdds: z.coerce.number().int().min(1).max(99).optional(),
  suggestedPricePerShareBch: z.coerce.number().min(0.00000546).max(0.1).optional(),
});
type RequestForm = z.infer<typeof requestSchema>;

export default function CreatePage() {
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<RequestForm>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      resolutionCriteria: "",
      expiresAt: "",
      requesterAddress: "",
    },
  });

  const onSubmit = (_data: RequestForm) => {
    setSubmitted(true);
  };

  const inputClass = "w-full bg-muted border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary/60 placeholder-muted-foreground";

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto">
        <div className="border border-border rounded-2xl bg-card p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Request Submitted!</h2>
          <p className="text-muted-foreground text-sm leading-relaxed mb-6">
            Thanks for your market suggestion. The CashMarket team reviews all requests and deploys approved markets as CashScript contracts on Bitcoin Cash. You'll be notified at your wallet address.
          </p>
          <div className="space-y-2 text-left mb-6">
            {[
              { icon: Clock, text: "Review typically takes 24–48 hours" },
              { icon: Shield, text: "All markets verified before going live" },
              { icon: Lightbulb, text: "Top-voted suggestions get priority" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                <Icon className="w-4 h-4 text-primary shrink-0" />
                <span className="text-xs text-muted-foreground">{text}</span>
              </div>
            ))}
          </div>
          <Link href="/">
            <button className="w-full bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
              Browse Markets →
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/">
          <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="btn-back">
            <ArrowLeft className="w-4 h-4" />
            Markets
          </button>
        </Link>
      </div>

      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold">Request a Market</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Suggest a prediction market. CashMarket's team reviews requests and deploys approved ones as CashScript contracts on BCH.
          </p>
        </div>
      </div>

      <div className="border border-amber-500/20 rounded-xl bg-amber-500/5 p-4 flex items-start gap-3">
        <Lightbulb className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
        <div className="text-xs text-muted-foreground leading-relaxed">
          <span className="text-amber-400 font-medium">How it works: </span>
          Markets on CashMarket are created by the CashMarket team to ensure quality and accurate resolution. Submit your idea and we'll review it. Popular requests go live first.
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" data-testid="form-request-market">
        <div className="border border-border rounded-xl bg-card p-5 space-y-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Market Idea</div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Question *</label>
            <input
              {...form.register("title")}
              data-testid="input-title"
              className={inputClass}
              placeholder="Will BCH reach $1000 before December 2025?"
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Why is this interesting? *</label>
            <textarea
              {...form.register("description")}
              data-testid="input-description"
              rows={3}
              className={`${inputClass} resize-none`}
              placeholder="Explain why people would want to trade this and what makes it meaningful..."
            />
            {form.formState.errors.description && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.description.message}</p>
            )}
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Category *</label>
            <select
              {...form.register("category")}
              data-testid="select-category"
              className={`${inputClass} cursor-pointer`}
            >
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {form.formState.errors.category && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.category.message}</p>
            )}
          </div>
        </div>

        <div className="border border-border rounded-xl bg-card p-5 space-y-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Resolution</div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">How should this resolve? *</label>
            <textarea
              {...form.register("resolutionCriteria")}
              data-testid="input-resolution-criteria"
              rows={3}
              className={`${inputClass} resize-none`}
              placeholder="e.g. Resolves YES if BCH/USD price on CoinGecko exceeds $1000 at any point before the expiry date."
            />
            {form.formState.errors.resolutionCriteria && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.resolutionCriteria.message}</p>
            )}
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">Suggested resolution date *</label>
            <input
              {...form.register("expiresAt")}
              data-testid="input-expires-at"
              type="datetime-local"
              className={inputClass}
            />
            {form.formState.errors.expiresAt && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.expiresAt.message}</p>
            )}
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">
              Suggested price per share <span className="text-muted-foreground/60">(optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                {...form.register("suggestedPricePerShareBch")}
                step="any"
                min="0.00000546"
                placeholder="0.001"
                className={`${inputClass} font-mono`}
              />
              <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">BCH / share</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">e.g. 0.001 = 1 share costs 0.001 BCH. Leave blank to use the default.</p>
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">
              Suggested initial YES probability <span className="text-muted-foreground/60">(optional)</span>
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                {...form.register("suggestedYesOdds")}
                min={1}
                max={99}
                step={1}
                defaultValue={50}
                className="flex-1 accent-primary cursor-pointer"
              />
              <span className="text-xs font-mono font-semibold w-20 text-right">
                {form.watch("suggestedYesOdds") ?? 50}% YES
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              What probability would you assign to YES? e.g. 30% if you think it's unlikely, 70% if likely.
            </p>
          </div>
        </div>

        <div className="border border-border rounded-xl bg-card p-5 space-y-4">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Your Contact</div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1.5">BCH Wallet Address *</label>
            <input
              {...form.register("requesterAddress")}
              data-testid="input-creator-address"
              className={`${inputClass} font-mono`}
              placeholder="bitcoincash:q..."
            />
            <p className="text-xs text-muted-foreground mt-1">We'll notify you via on-chain message when your market is approved.</p>
            {form.formState.errors.requesterAddress && (
              <p className="text-xs text-destructive mt-1">{form.formState.errors.requesterAddress.message}</p>
            )}
          </div>
        </div>

        <button
          type="submit"
          data-testid="btn-submit-create"
          className="w-full bg-primary text-primary-foreground rounded-xl py-3 text-sm font-semibold hover:bg-primary/90 transition-colors"
        >
          Submit Market Request
        </button>

        <p className="text-xs text-muted-foreground text-center">
          All approved markets are deployed as CashScript P2SH contracts on Bitcoin Cash.
        </p>
      </form>
    </div>
  );
}
