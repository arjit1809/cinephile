import React from "react";
import { Film, Clapperboard, Share2 } from "lucide-react";
import { useGetWatchlist } from "@workspace/api-client-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { WatchlistItemCard } from "./watchlist-item-card";
import { useToast } from "@/hooks/use-toast";

interface WatchlistSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function WatchlistSheet({ open, onOpenChange }: WatchlistSheetProps) {
  const { data: watchlistData, isLoading } = useGetWatchlist();
  const { toast } = useToast();
  
  const items = watchlistData?.items || [];
  const count = watchlistData?.count || 0;

  const handleExport = () => {
    if (items.length === 0) return;
    
    // Copy as formatted text
    const text = items.map(i => `- ${i.title} (${i.year}) dir. ${i.director}`).join("\n");
    const shareText = `My Cinephile AI Screening List:\n\n${text}`;
    
    navigator.clipboard.writeText(shareText).then(() => {
      toast({
        title: "Exported",
        description: "Screening list copied to clipboard.",
      });
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md border-l-border/50 bg-background/95 backdrop-blur-xl p-0 flex flex-col">
        <SheetHeader className="px-6 py-6 border-b border-border/50 flex flex-row items-center justify-between space-y-0">
          <div>
            <SheetTitle className="font-serif text-2xl font-bold flex items-center gap-2 text-foreground">
              <Film className="w-6 h-6 text-primary" />
              Screening List
            </SheetTitle>
            <SheetDescription className="font-mono text-xs uppercase tracking-widest text-muted-foreground mt-1">
              {count} {count === 1 ? "film" : "films"} curated for viewing
            </SheetDescription>
          </div>
          {count > 0 && (
            <Button variant="outline" size="sm" onClick={handleExport} className="font-mono text-[10px] uppercase tracking-widest h-8 bg-card/50">
              <Share2 className="w-3 h-3 mr-2" /> Export
            </Button>
          )}
        </SheetHeader>
        
        <ScrollArea className="flex-1">
          <div className="p-6 flex flex-col gap-6 pb-20">
            {isLoading ? (
              <div className="flex flex-col gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-[200px] rounded-xl bg-card/50 border border-border/50 animate-pulse" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Clapperboard className="w-16 h-16 text-muted-foreground/30 mb-6" />
                <h3 className="text-xl font-serif text-foreground mb-2">Your screening list is empty</h3>
                <p className="text-muted-foreground text-sm max-w-[250px]">
                  Discover new films and add them to your personal cinematic diary.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {items.map((item) => (
                  <WatchlistItemCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
