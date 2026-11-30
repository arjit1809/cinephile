import React, { useState } from "react";
import { Film } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { customFetch } from "@workspace/api-client-react/src/custom-fetch";
import { useToast } from "@/hooks/use-toast";

interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AuthModal({ open, onOpenChange }: AuthModalProps) {
  const { setUser } = useAuth();
  const { toast } = useToast();
  
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const isRegister = activeTab === "register";

    try {
      if (isRegister) {
        if (!displayName.trim()) throw new Error("Display name is required");
        if (password.length < 8) throw new Error("Password must be at least 8 characters");
      }

      const body = isRegister 
        ? JSON.stringify({ email, password, displayName })
        : JSON.stringify({ email, password });

      const res = await customFetch<{ user: any }>(`/api/auth/${isRegister ? 'register' : 'login'}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });

      setUser(res.user);
      onOpenChange(false);
      toast({
        title: isRegister ? "Welcome to Cinephile AI!" : "Welcome back!",
        description: "Your session has been started.",
      });
      
    } catch (err: any) {
      setError(err?.data?.error || err.message || "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-background/95 backdrop-blur-xl border-border/50">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl font-bold flex items-center gap-2 text-foreground">
            <Film className="w-6 h-6 text-primary" />
            {activeTab === "login" ? "Sign In" : "Join Cinephile AI"}
          </DialogTitle>
          <DialogDescription className="font-serif italic text-muted-foreground">
            {activeTab === "login" 
              ? "Access your personal screening list and curated recommendations."
              : "Create an account to save films to your personal screening list."}
          </DialogDescription>
        </DialogHeader>

        <Tabs 
          value={activeTab} 
          onValueChange={(v) => { setActiveTab(v as any); setError(null); }} 
          className="w-full mt-4"
        >
          <TabsList className="grid w-full grid-cols-2 bg-muted/50">
            <TabsTrigger value="login" className="font-mono text-xs uppercase tracking-widest">Sign In</TabsTrigger>
            <TabsTrigger value="register" className="font-mono text-xs uppercase tracking-widest">Register</TabsTrigger>
          </TabsList>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {activeTab === "register" && (
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input 
                  id="displayName" 
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Quentin" 
                  className="bg-card/50"
                  required={activeTab === "register"}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="director@example.com" 
                className="bg-card/50"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={activeTab === "register" ? "At least 8 characters" : "••••••••"} 
                className="bg-card/50"
                required
              />
            </div>

            {error && (
              <p className="text-sm font-medium text-destructive mt-2">{error}</p>
            )}

            <Button type="submit" className="w-full mt-6" disabled={isLoading}>
              {isLoading ? "Loading..." : (activeTab === "login" ? "Sign In" : "Create Account")}
            </Button>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
