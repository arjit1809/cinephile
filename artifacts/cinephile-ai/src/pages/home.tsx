import React, { useState, useEffect, useRef } from "react";
import { Search, Film, Sparkles, AlertCircle, X, Bookmark } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  useRecommendMovies, 
  useGetQuerySuggestions, 
  useGetGenres,
  useGetWatchlist
} from "@workspace/api-client-react";
import { MovieCard } from "@/components/movie-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WatchlistSheet } from "@/components/watchlist-sheet";

import { useAuth } from "@/lib/auth-context";
import { AuthModal } from "@/components/auth-modal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LogOut, User } from "lucide-react";

export default function Home() {
  const { user, logout } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: suggestionsData } = useGetQuerySuggestions();
  const { data: genresData } = useGetGenres();
  const { data: watchlistData } = useGetWatchlist();
  
  const watchlistCount = watchlistData?.count || 0;
  const watchlistIds = new Set(watchlistData?.items?.map(item => item.movieId) || []);

  const recommendMutation = useRecommendMovies();

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim() || recommendMutation.isPending) return;
    
    // Add genre to query if selected
    const finalQuery = selectedGenre 
      ? `${query.trim()} (must be a ${selectedGenre} movie)` 
      : query.trim();
      
    recommendMutation.mutate({ 
      data: { query: finalQuery, limit: 12 } 
    });
  };

  const handleTonightsPick = () => {
    if (suggestionsData?.suggestions) {
      const suggestions = suggestionsData.suggestions;
      const pick = suggestions[Math.floor(Math.random() * suggestions.length)];
      setQuery(pick);
      setTimeout(() => {
        recommendMutation.mutate({
          data: { query: pick, limit: 12 }
        });
      }, 100);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    setTimeout(() => {
      // Automatically search when a suggestion is clicked
      recommendMutation.mutate({ 
        data: { query: suggestion, limit: 12 } 
      });
    }, 100);
  };

  const isInitialState = !recommendMutation.data && !recommendMutation.isPending && !recommendMutation.isError;
  const hasData = !!recommendMutation.data;

  return (
    <div className="min-h-[100dvh] flex flex-col relative w-full selection:bg-primary selection:text-primary-foreground">
      {/* Background cinematic lighting effect */}
      <div className="fixed inset-0 pointer-events-none z-[-1] bg-background">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[50vh] bg-primary/10 blur-[120px] rounded-full opacity-50 mix-blend-screen animate-projector-flicker" />
      </div>

      <div className="fixed top-6 right-6 z-50 flex items-center gap-4">
        {user ? (
          <div className="flex items-center gap-2">
            <span className="text-sm font-serif italic text-muted-foreground mr-2 hidden sm:inline-block">
              {user.displayName}
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full w-10 h-10 bg-background/50 backdrop-blur-sm border-border/50 hover:bg-destructive/10 hover:text-destructive transition-all"
              onClick={() => logout()}
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full w-12 h-12 bg-background/80 backdrop-blur-md border-border/50 shadow-lg hover:border-primary/50 hover:text-primary transition-all relative"
              onClick={() => setIsWatchlistOpen(true)}
            >
              <Bookmark className="w-5 h-5" />
              {watchlistCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {watchlistCount}
                </span>
              )}
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            className="rounded-full bg-background/80 backdrop-blur-md border-border/50 shadow-lg hover:border-primary/50 hover:text-primary transition-all font-mono text-xs tracking-widest uppercase h-10"
            onClick={() => setIsAuthModalOpen(true)}
          >
            <User className="w-4 h-4 mr-2" />
            Sign In
          </Button>
        )}
      </div>

      <AuthModal open={isAuthModalOpen} onOpenChange={setIsAuthModalOpen} />
      
      {user && <WatchlistSheet open={isWatchlistOpen} onOpenChange={setIsWatchlistOpen} />}

      <main className="flex-1 flex flex-col px-4 sm:px-6 lg:px-8 py-12 max-w-6xl mx-auto w-full">
        
        {/* Header / Hero Section */}
        <motion.div 
          layout
          className={`flex flex-col items-center justify-center w-full transition-all duration-700 ease-in-out ${
            isInitialState ? "mt-[15vh]" : "mt-0 mb-12"
          }`}
        >
          <motion.div 
            layoutId="logo"
            className="flex items-center gap-3 mb-6"
          >
            <Film className="w-8 h-8 text-primary" />
            <h1 className="text-3xl sm:text-4xl font-serif font-black tracking-tight uppercase text-foreground">
              Cinephile <span className="text-primary italic">AI</span>
            </h1>
          </motion.div>

          <AnimatePresence>
            {isInitialState && (
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0, margin: 0 }}
                className="text-lg sm:text-xl text-muted-foreground font-serif italic mb-8 text-center max-w-2xl"
              >
                Describe the exact cinematic experience you're craving. 
                Don't hold back. We know every film ever made.
              </motion.p>
            )}
          </AnimatePresence>

          <Tabs defaultValue="describe" className="w-full max-w-3xl">
            <AnimatePresence>
              {isInitialState && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex justify-center mb-6"
                >
                  <TabsList className="bg-muted/50 border border-border/30">
                    <TabsTrigger value="describe" className="font-mono text-xs uppercase tracking-widest">
                      <Search className="w-3 h-3 mr-2" /> Describe It
                    </TabsTrigger>
                    <TabsTrigger value="browse" className="font-mono text-xs uppercase tracking-widest">
                      <Film className="w-3 h-3 mr-2" /> Browse
                    </TabsTrigger>
                  </TabsList>
                </motion.div>
              )}
            </AnimatePresence>

            <TabsContent value="describe" className="mt-0">
              {/* Search Box */}
              <motion.form 
                layoutId="search-form"
                onSubmit={handleSearch}
                className="w-full relative group"
              >
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
                <div className="relative flex items-center bg-card/80 backdrop-blur-md border border-border/50 rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/5 focus-within:ring-primary/50 focus-within:border-primary/50 transition-all duration-300">
                  <div className="pl-6 pr-2 text-muted-foreground">
                    <Search className="w-6 h-6" />
                  </div>
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="A neo-noir thriller set in a neon-lit city..."
                    className="flex-1 bg-transparent border-none py-6 px-4 text-lg sm:text-xl text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-0 font-serif"
                    disabled={recommendMutation.isPending}
                    data-testid="input-search"
                  />
                  {query && !recommendMutation.isPending && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="p-2 text-muted-foreground hover:text-foreground transition-colors mr-2"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                  <Button 
                    type="submit" 
                    size="lg"
                    disabled={!query.trim() || recommendMutation.isPending}
                    className="mr-3 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-bold tracking-wide uppercase px-8 h-12 shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all hover:shadow-[0_0_30px_rgba(212,175,55,0.5)]"
                    data-testid="button-search"
                  >
                    Discover
                  </Button>
                </div>
              </motion.form>

              {/* Suggestions */}
              <AnimatePresence>
                {isInitialState && suggestionsData?.suggestions && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex flex-col items-center mt-8"
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <Button 
                        variant="secondary" 
                        size="sm" 
                        onClick={handleTonightsPick}
                        className="font-mono text-xs uppercase tracking-widest bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20"
                      >
                        <Sparkles className="w-3 h-3 mr-2" /> Tonight's Pick
                      </Button>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {suggestionsData.suggestions.slice(0, 5).map((suggestion, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="px-4 py-2 rounded-full border border-border/50 bg-card/30 hover:bg-primary/10 hover:border-primary/30 hover:text-primary text-sm font-serif italic text-muted-foreground transition-all duration-300"
                        >
                          "{suggestion}"
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </TabsContent>

            <TabsContent value="browse" className="mt-0">
              <AnimatePresence>
                {isInitialState && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex flex-col items-center p-8 bg-card/50 backdrop-blur-md border border-border/50 rounded-2xl shadow-xl w-full"
                  >
                    <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-6">Explore by Genre</p>
                    {genresData?.genres && (
                      <div className="flex flex-wrap justify-center gap-3">
                        {genresData.genres.map((genre) => (
                          <button
                            key={genre}
                            onClick={() => {
                              setSelectedGenre(genre === selectedGenre ? null : genre);
                              if (genre !== selectedGenre && !query) {
                                // Provide a default generic query if browsing
                                setQuery(`Best ${genre} movies`);
                              }
                            }}
                            className={`px-4 py-2 rounded-lg border font-mono text-sm tracking-wider uppercase transition-all ${
                              selectedGenre === genre 
                                ? "bg-secondary text-secondary-foreground border-secondary shadow-[0_0_15px_rgba(220,38,38,0.3)]" 
                                : "bg-background/80 text-muted-foreground border-border/50 hover:border-foreground/30 hover:bg-card"
                            }`}
                          >
                            {genre}
                          </button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </TabsContent>
          </Tabs>



        {/* Loading State - Cinematic */}
        <AnimatePresence mode="wait">
          {recommendMutation.isPending && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 w-full flex-1"
            >
              <div className="relative w-24 h-24 mb-8 flex items-center justify-center">
                <div className="absolute inset-0 border-t-2 border-primary rounded-full animate-spin [animation-duration:3s]" />
                <div className="absolute inset-2 border-r-2 border-secondary rounded-full animate-spin [animation-duration:2s] animation-direction-reverse" />
                <Film className="w-8 h-8 text-primary animate-pulse" />
              </div>
              <h2 className="text-2xl font-serif italic text-foreground tracking-wide animate-pulse">
                Searching the archives...
              </h2>
              <p className="text-muted-foreground font-mono text-xs uppercase tracking-widest mt-4">
                Analyzing cinematic matches
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        {recommendMutation.isError && !recommendMutation.isPending && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <AlertCircle className="w-12 h-12 text-destructive mb-4" />
            <h3 className="text-xl font-serif text-foreground mb-2">The projector jammed.</h3>
            <p className="text-muted-foreground">We couldn't retrieve recommendations right now. Please try again.</p>
            <Button 
              variant="outline" 
              className="mt-6"
              onClick={() => handleSearch()}
            >
              Retry Search
            </Button>
          </motion.div>
        )}

        {/* Results */}
        {hasData && !recommendMutation.isPending && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full flex flex-col gap-8 pb-20"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-border/50 pb-4 gap-4">
              <div>
                <h2 className="text-2xl font-serif font-bold text-foreground flex items-center gap-2">
                  Curated for you <Sparkles className="w-5 h-5 text-primary" />
                </h2>
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  <p className="text-muted-foreground text-sm">
                    Found {recommendMutation.data.totalFound} matches for "{recommendMutation.data.query}"
                  </p>
                  {selectedGenre && (
                    <Badge variant="secondary" className="pl-2 pr-1 py-1 flex items-center gap-1 bg-secondary/20 text-secondary-foreground border-secondary/30 text-xs shadow-[0_0_10px_rgba(220,38,38,0.2)]">
                      {selectedGenre}
                      <button 
                        onClick={() => setSelectedGenre(null)}
                        className="p-0.5 rounded-full hover:bg-secondary/30 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              {recommendMutation.data.movies.map((movie, index) => (
                <MovieCard 
                  key={movie.id} 
                  movie={movie} 
                  index={index} 
                  watchlistIds={watchlistIds} 
                  onRequireAuth={() => setIsAuthModalOpen(true)}
                  onFindSimilar={(title) => handleSuggestionClick(`Movies similar to ${title}`)}
                />
              ))}
            </div>
            
            {recommendMutation.data.movies.length === 0 && (
              <div className="text-center py-20">
                <p className="text-xl font-serif text-muted-foreground italic">
                  We searched every reel, but found no exact matches for this specific query.
                </p>
                <Button 
                  variant="link" 
                  className="mt-6 text-primary"
                  onClick={() => setQuery("")}
                >
                  Clear search and try again
                </Button>
              </div>
            )}
          </motion.div>
        )}

      </main>
    </div>
  );
}
