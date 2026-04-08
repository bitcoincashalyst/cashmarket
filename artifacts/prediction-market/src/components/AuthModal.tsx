import { useState } from "react";
import { X, Zap, Wallet } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Min 6 characters"),
});
const signupSchema = loginSchema.extend({
  username: z.string().min(3, "Min 3 characters"),
});

type LoginForm = z.infer<typeof loginSchema>;
type SignupForm = z.infer<typeof signupSchema>;

interface Props {
  mode: "login" | "signup";
  onClose: () => void;
  onSwitchMode: (m: "login" | "signup") => void;
  onOpenWallet: () => void;
}

export default function AuthModal({ mode, onClose, onSwitchMode, onOpenWallet }: Props) {
  const [submitted, setSubmitted] = useState(false);
  const [walletSubmitted, setWalletSubmitted] = useState(false);

  const loginForm = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const signupForm = useForm<SignupForm>({ resolver: zodResolver(signupSchema), defaultValues: { email: "", password: "", username: "" } });

  const inputClass = "w-full bg-muted border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary/60 placeholder-muted-foreground";

  const handleLogin = () => setSubmitted(true);
  const handleSignup = () => setSubmitted(true);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl w-full max-w-sm mx-4 shadow-2xl">
        <div className="p-6">
          <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors" data-testid="btn-close-modal">
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="font-bold text-lg">CashMarket</span>
          </div>

          {submitted || walletSubmitted ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-3">
                {walletSubmitted ? <Wallet className="w-6 h-6 text-primary" /> : <Zap className="w-6 h-6 text-primary" />}
              </div>
              <h2 className="font-bold text-lg mb-1">
                {walletSubmitted ? "Wallet connected!" : mode === "login" ? "Welcome back!" : "Account created!"}
              </h2>
              <p className="text-sm text-muted-foreground mb-4">
                {walletSubmitted
                  ? "Your BCH wallet is now linked. You can make predictions using your wallet address."
                  : "You can use any BCH wallet address to make predictions on CashMarket markets."}
              </p>
              <button onClick={onClose} className="w-full bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
                Start predicting →
              </button>
            </div>
          ) : (
            <>
              <h2 className="font-bold text-xl mb-1">{mode === "login" ? "Log in" : "Sign up"}</h2>
              <p className="text-sm text-muted-foreground mb-5">
                {mode === "login" ? "Welcome back to CashMarket" : "Start predicting with BCH"}
              </p>

              {mode === "signup" ? (
                <div className="space-y-3">
                  <form onSubmit={signupForm.handleSubmit(handleSignup)} className="space-y-3">
                    <div>
                      <input {...signupForm.register("username")} data-testid="input-username" className={inputClass} placeholder="Username" />
                      {signupForm.formState.errors.username && <p className="text-xs text-destructive mt-1">{signupForm.formState.errors.username.message}</p>}
                    </div>
                    <div>
                      <input {...signupForm.register("email")} data-testid="input-email" className={inputClass} placeholder="Email" type="email" />
                      {signupForm.formState.errors.email && <p className="text-xs text-destructive mt-1">{signupForm.formState.errors.email.message}</p>}
                    </div>
                    <div>
                      <input {...signupForm.register("password")} data-testid="input-password" className={inputClass} placeholder="Password" type="password" />
                      {signupForm.formState.errors.password && <p className="text-xs text-destructive mt-1">{signupForm.formState.errors.password.message}</p>}
                    </div>
                    <button type="submit" data-testid="btn-submit-auth" className="w-full bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors mt-2">
                      Create account
                    </button>
                  </form>
                  <div className="relative flex items-center gap-3">
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">or</span>
                    <div className="flex-1 h-px bg-border" />
                  </div>
                  <button
                    type="button"
                    onClick={onOpenWallet}
                    data-testid="btn-wallet-connect"
                    className="w-full flex items-center justify-center gap-2 border border-border rounded-lg py-2.5 text-sm font-medium hover:border-primary/50 hover:bg-muted/50 transition-colors"
                  >
                    <Wallet className="w-4 h-4 text-primary" />
                    Connect BCH Wallet
                  </button>
                </div>
              ) : (
                <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-3">
                  <div>
                    <input {...loginForm.register("email")} data-testid="input-email" className={inputClass} placeholder="Email" type="email" />
                    {loginForm.formState.errors.email && <p className="text-xs text-destructive mt-1">{loginForm.formState.errors.email.message}</p>}
                  </div>
                  <div>
                    <input {...loginForm.register("password")} data-testid="input-password" className={inputClass} placeholder="Password" type="password" />
                    {loginForm.formState.errors.password && <p className="text-xs text-destructive mt-1">{loginForm.formState.errors.password.message}</p>}
                  </div>
                  <button type="submit" data-testid="btn-submit-auth" className="w-full bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors mt-2">
                    Log in
                  </button>
                </form>
              )}

              <p className="text-center text-xs text-muted-foreground mt-4">
                {mode === "login" ? "Don't have an account? " : "Already have an account? "}
                <button
                  onClick={() => onSwitchMode(mode === "login" ? "signup" : "login")}
                  className="text-primary hover:underline font-medium"
                  data-testid="btn-switch-mode"
                >
                  {mode === "login" ? "Sign up" : "Log in"}
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
