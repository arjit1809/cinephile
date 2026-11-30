import React, { useState, useEffect } from "react";
import { Trash2, Star } from "lucide-react";
import { useUpdateWatchlistItem, useRemoveFromWatchlist, getGetWatchlistQueryKey } from "@workspace/api-client-react";
import type { WatchlistItem } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface WatchlistItemCardProps {
  item: WatchlistItem;
}

export function WatchlistItemCard({ item }: WatchlistItemCardProps) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(item.notes || "");

  const updateMutation = useUpdateWatchlistItem();
  const removeMutation = useRemoveFromWatchlist();

  useEffect(() => {
    setNotes(item.notes || "");
  }, [item.notes]);

  const handleNotesBlur = () => {
    if (notes !== (item.notes || "")) {
      updateMutation.mutate(
        { id: item.id, data: { notes } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
          },
        }
      );
    }
  };

  const handleRemove = () => {
    removeMutation.mutate(
      { id: item.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
        },
      }
    );
  };

  return (
    <div className="group flex flex-col gap-4 p-4 rounded-xl bg-card border border-border/50 transition-colors hover:border-primary/30">
      <div className="flex gap-4">
        <div className="shrink-0 w-20 aspect-[2/3] rounded-md overflow-hidden relative shadow-lg">
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to bottom right, ${item.posterColor}, #000)`,
            }}
          />
          <div className="absolute inset-0 bg-black/20 mix-blend-overlay" />
          <div className="absolute inset-0 flex items-center justify-center p-2 text-center opacity-30 mix-blend-overlay font-serif text-lg font-black italic tracking-tighter uppercase break-words leading-none transform -rotate-12 scale-150">
            {item.title}
          </div>
        </div>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex justify-between items-start gap-2">
            <h4 className="font-serif font-bold text-lg text-foreground leading-tight line-clamp-2">
              {item.title}
            </h4>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0 -mt-1 -mr-2"
              onClick={handleRemove}
              disabled={removeMutation.isPending}
            >
              <Trash2 className="w-4 h-4" />
              <span className="sr-only">Remove</span>
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground uppercase mt-1 mb-2">
            <span>{item.year}</span>
            <span className="w-1 h-1 rounded-full bg-border" />
            <span className="truncate">{item.director}</span>
          </div>

          <div className="flex flex-wrap gap-1 mt-auto">
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/40 border border-border/50 text-[10px]">
              <Star className="w-3 h-3 text-primary fill-primary" />
              <span className="font-bold text-foreground font-mono">{item.rating.toFixed(1)}</span>
            </div>
            {item.genres.slice(0, 2).map((genre) => (
              <Badge key={genre} variant="secondary" className="bg-secondary/10 text-secondary-foreground hover:bg-secondary/20 border-secondary/20 font-mono text-[9px] tracking-widest uppercase px-1.5 py-0">
                {genre}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      {item.explanation && (
        <div className="relative pl-3 border-l-2 border-primary/30">
          <p className="text-xs font-serif italic text-muted-foreground line-clamp-3">
            "{item.explanation}"
          </p>
        </div>
      )}

      <div className="mt-1">
        <Textarea
          placeholder="Add a personal note about why you want to watch this..."
          className="min-h-[80px] text-sm bg-background/50 border-border/50 focus-visible:ring-primary/30 placeholder:text-muted-foreground/40 resize-none font-sans"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={handleNotesBlur}
          disabled={updateMutation.isPending}
        />
      </div>
    </div>
  );
}
