import React from "react";
import { Star, Clock, BookmarkPlus, BookmarkCheck } from "lucide-react";
import { motion } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useAddToWatchlist, 
  getGetWatchlistQueryKey,
} from "@workspace/api-client-react";
import type { MovieRecommendation } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

interface MovieCardProps {
  movie: MovieRecommendation;
  index: number;
  watchlistIds?: Set<number>;
  onRequireAuth?: () => void;
  onFindSimilar?: (title: string) => void;
}

export function MovieCard({ 
  movie, 
  index, 
  watchlistIds = new Set(),
  onRequireAuth,
  onFindSimilar
}: MovieCardProps) {
  const queryClient = useQueryClient();
  const addMutation = useAddToWatchlist();
  const { user } = useAuth();

  const isSaved = watchlistIds.has(movie.id);

  const handleToggleWatchlist = () => {
    if (isSaved) return;
    if (!user && onRequireAuth) {
      onRequireAuth();
      return;
    }

    addMutation.mutate(
      {
        data: {
          movieId: movie.id,
          title: movie.title,
          year: movie.year,
          genres: movie.genres,
          director: movie.director,
          runtime: movie.runtime,
          rating: movie.rating,
          overview: movie.overview,
          posterColor: movie.posterColor,
          explanation: movie.explanation,
          notes: "",
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
        },
        onError: (err: any) => {
          if (err?.status === 409) {
            // Already added
          }
        },
      }
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.1, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="group relative flex flex-col sm:flex-row gap-6 p-6 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50 hover:bg-card/80 hover:border-primary/30 transition-all duration-500 overflow-hidden"
      data-testid={`movie-card-${movie.id}`}
    >
      {/* Cinematic ambient glow on hover */}
      <div 
        className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-700 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 0%, ${movie.posterColor}, transparent 70%)`
        }}
      />

      {/* Poster Placeholder */}
      <div className="shrink-0 w-full sm:w-[180px] aspect-[2/3] rounded-lg overflow-hidden relative shadow-2xl">
        <div 
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to bottom right, ${movie.posterColor}, #000)`
          }}
        />
        <div className="absolute inset-0 bg-black/20 mix-blend-overlay" />
        <div className="absolute inset-0 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]" />
        
        {/* Subtle title overlay in poster */}
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center opacity-30 mix-blend-overlay font-serif text-3xl font-black italic tracking-tighter uppercase break-words leading-none transform -rotate-12 scale-150">
          {movie.title}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col min-w-0 z-10">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-2 pr-10">
          <div>
            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
              {movie.title}
            </h3>
            <div className="flex items-center gap-3 text-muted-foreground text-sm font-mono uppercase tracking-wider">
              <span>{movie.year}</span>
              <span className="w-1 h-1 rounded-full bg-border" />
              <span>{movie.director}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black/40 border border-border/50 shadow-inner">
            <Star className="w-4 h-4 fill-primary text-primary" />
            <span className="font-bold text-foreground font-mono">{movie.rating.toFixed(1)}</span>
            <span className="text-muted-foreground text-xs font-mono">/10</span>
          </div>
        </div>

        {/* Watchlist Button */}
        <Button
          variant="ghost"
          size="icon"
          className={`absolute top-4 right-4 h-10 w-10 rounded-full bg-background/50 backdrop-blur-sm border transition-all duration-300 z-20 ${
            isSaved 
              ? "border-primary/50 text-primary hover:bg-primary/10 hover:text-primary" 
              : "border-border/50 text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/10"
          }`}
          onClick={handleToggleWatchlist}
          disabled={isSaved || addMutation.isPending}
          title={isSaved ? "In Screening List" : "Add to Screening List"}
        >
          {isSaved ? <BookmarkCheck className="w-5 h-5 fill-primary/20" /> : <BookmarkPlus className="w-5 h-5" />}
        </Button>

        <div className="flex flex-wrap gap-2 mb-6">
          {movie.genres.map(genre => (
            <Badge key={genre} variant="secondary" className="bg-secondary/10 text-secondary-foreground hover:bg-secondary/20 border-secondary/20 font-mono text-[10px] tracking-widest uppercase">
              {genre}
            </Badge>
          ))}
          {movie.runtime && (
            <Badge variant="outline" className="gap-1 font-mono text-[10px] tracking-widest uppercase border-border/50 text-muted-foreground">
              <Clock className="w-3 h-3" />
              {movie.runtime}m
            </Badge>
          )}
        </div>

        <div className="mb-6">
          <p className="text-muted-foreground leading-relaxed line-clamp-2 text-sm sm:text-base">
            {movie.overview}
          </p>
        </div>

        {/* AI Explanation - The Magic */}
        <div className="mt-auto relative">
          <div className="absolute -left-4 top-0 bottom-0 w-1 bg-primary/20 rounded-full" />
          <p className="text-foreground/90 font-serif italic text-lg leading-relaxed pl-2 relative z-10">
            "{movie.explanation}"
          </p>
          
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 flex items-center gap-3">
              <div className="h-1 flex-1 bg-border/50 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${movie.matchScore * 100}%` }}
                  transition={{ duration: 1, delay: index * 0.1 + 0.5, ease: "easeOut" }}
                />
              </div>
              <span className="text-xs font-mono text-primary font-bold tracking-widest">
                {Math.round(movie.matchScore * 100)}% MATCH
              </span>
            </div>
            {onFindSimilar && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => onFindSimilar(movie.title)}
                className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors border border-transparent hover:border-primary/20 backdrop-blur-sm"
              >
                Find Similar
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
