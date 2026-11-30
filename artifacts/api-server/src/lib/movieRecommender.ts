import { openai } from "@workspace/integrations-openai-ai-server";
import { MOVIES, type Movie } from "./movieDatabase";
import { logger } from "./logger";

export interface MovieRecommendation {
  id: number;
  title: string;
  year: number;
  genres: string[];
  director: string;
  runtime: number | null;
  rating: number;
  overview: string;
  explanation: string;
  posterColor: string;
  matchScore: number;
}

/** Lightweight keyword pre-scorer — used only to build the candidate pool */
function scoreMovieForQuery(movie: Movie, query: string): number {
  const q = query.toLowerCase();
  let score = 0;

  const words = q.split(/\s+/).filter((w) => w.length > 2);

  for (const keyword of movie.keywords) {
    for (const word of words) {
      if (keyword.toLowerCase().includes(word) || word.includes(keyword.toLowerCase())) {
        score += 2;
      }
    }
  }

  for (const genre of movie.genres) {
    if (q.includes(genre.toLowerCase())) {
      score += 3;
    }
  }

  if (q.includes(movie.title.toLowerCase())) score += 5;
  if (q.includes(movie.director.toLowerCase())) score += 4;
  if (q.includes(movie.year.toString())) score += 2;

  const decadeMatch = q.match(/(\d{4})s/);
  if (decadeMatch) {
    const decade = parseInt(decadeMatch[1], 10);
    if (movie.year >= decade && movie.year < decade + 10) score += 3;
  }

  if (q.includes("happy") || q.includes("uplifting") || q.includes("feel-good")) {
    const happyKeywords = ["uplifting", "feel-good", "happy ending", "heartwarming", "charming", "wholesome"];
    if (movie.keywords.some((k) => happyKeywords.some((h) => k.includes(h)))) score += 3;
  }

  if (q.includes("dark") || q.includes("gritty") || q.includes("intense")) {
    const darkKeywords = ["dark", "intense", "disturbing", "unsettling", "nihilistic", "gritty"];
    if (movie.keywords.some((k) => darkKeywords.some((h) => k.includes(h)))) score += 2;
  }

  if (q.includes("funny") || q.includes("comedy") || q.includes("humor")) {
    if (movie.genres.some((g) => g.toLowerCase() === "comedy")) score += 4;
  }

  if (q.includes("romance") || q.includes("romantic") || q.includes("love")) {
    if (movie.genres.some((g) => g.toLowerCase() === "romance")) score += 4;
  }

  if (q.includes("anime") || q.includes("animated") || q.includes("animation")) {
    if (movie.genres.some((g) => g.toLowerCase() === "animation")) score += 5;
  }

  if (q.includes("visually") || q.includes("beautiful") || q.includes("stunning") || q.includes("cinematograph")) {
    const visualKeywords = ["visually stunning", "beautiful", "atmospheric", "colorful"];
    if (movie.keywords.some((k) => visualKeywords.some((v) => k.includes(v)))) score += 2;
  }

  return score;
}

/**
 * Main recommendation function.
 *
 * Flow:
 *  1. Score all films with keyword heuristics to build a candidate pool (top 20 or bottom-limit fallback)
 *  2. Pass the candidates + query to the LLM in ONE call — it selects the best `limit` films
 *     AND writes personalized explanations simultaneously
 *  3. Graceful fallback if LLM fails: return keyword-scored results with generic blurbs
 */
export async function recommendMovies(
  query: string,
  limit = 8,
): Promise<MovieRecommendation[]> {
  const validMovies = MOVIES.filter((m) => m.overview && m.keywords.length > 0);

  const scored = validMovies
    .map((movie) => ({ movie, score: scoreMovieForQuery(movie, query) }))
    .sort((a, b) => b.score - a.score);

  // Build candidate pool: top keyword scorers (at least 20, or all if few match)
  const positivelyScored = scored.filter((item) => item.score > 0);
  const candidates =
    positivelyScored.length >= limit
      ? positivelyScored.slice(0, Math.min(positivelyScored.length, 20)).map((i) => i.movie)
      : validMovies.sort((a, b) => b.rating - a.rating).slice(0, 20);

  const maxKeywordScore = scored.length > 0 ? (scored[0].score || 1) : 1;

  return selectAndExplainWithLLM(candidates, query, limit, scored, maxKeywordScore);
}

async function selectAndExplainWithLLM(
  candidates: Movie[],
  query: string,
  limit: number,
  allScored: { movie: Movie; score: number }[],
  maxKeywordScore: number,
): Promise<MovieRecommendation[]> {
  const movieList = candidates
    .map(
      (m, i) =>
        `${i + 1}. ID:${m.id} | "${m.title}" (${m.year}) | Dir: ${m.director} | Genres: ${m.genres.join(", ")} | Rating: ${m.rating}/10 | Overview: ${m.overview}`,
    )
    .join("\n");

  const prompt = `You are a passionate, knowledgeable film critic. A user is searching for movies with this request:

"${query}"

Here are ${candidates.length} candidate films:

${movieList}

Your task:
1. SELECT the best ${limit} films from this list that most closely match the user's request. Consider mood, genre, themes, tone, and any specific elements they mention.
2. For each selected film, write a personalized 1–2 sentence explanation of WHY it matches — be specific, enthusiastic, and reference elements from the user's query directly.
3. Return ONLY a JSON array in this exact format (no markdown, no extra text):
[
  {"id": <number>, "explanation": "<your explanation>", "matchScore": <0.0–1.0>},
  ...
]

Rules:
- Select EXACTLY ${limit} films (or fewer only if there are fewer candidates)
- matchScore should reflect how well the film fits the query (1.0 = perfect match)
- Be honest about match quality — don't inflate scores`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    const content = response.choices[0]?.message?.content ?? "";

    type LLMResult = { id: number; explanation: string; matchScore: number };
    let llmResults: LLMResult[] = [];

    try {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        llmResults = JSON.parse(jsonMatch[0]);
      }
    } catch {
      logger.warn("Failed to parse LLM JSON response, falling back to keyword results");
    }

    if (llmResults.length === 0) {
      return buildFallbackResults(candidates.slice(0, limit), query, allScored, maxKeywordScore);
    }

    // Build final result set from LLM selections
    const results: MovieRecommendation[] = [];
    for (const llmItem of llmResults) {
      const movie = candidates.find((m) => m.id === llmItem.id);
      if (!movie) continue;

      results.push({
        id: movie.id,
        title: movie.title,
        year: movie.year,
        genres: movie.genres,
        director: movie.director,
        runtime: movie.runtime,
        rating: movie.rating,
        overview: movie.overview,
        explanation: llmItem.explanation ?? `A compelling match — "${movie.title}" delivers the cinematic experience you're looking for.`,
        posterColor: movie.posterColor,
        matchScore: Math.min(Math.max(llmItem.matchScore ?? 0.5, 0), 1),
      });
    }

    return results;
  } catch (err) {
    logger.error({ err }, "LLM selection+explanation failed, using keyword fallback");
    return buildFallbackResults(candidates.slice(0, limit), query, allScored, maxKeywordScore);
  }
}

function buildFallbackResults(
  movies: Movie[],
  query: string,
  allScored: { movie: Movie; score: number }[],
  maxKeywordScore: number,
): MovieRecommendation[] {
  return movies.map((movie) => {
    const rawScore = allScored.find((s) => s.movie.id === movie.id)?.score ?? 0;
    const matchScore = maxKeywordScore > 0 ? Math.min(rawScore / maxKeywordScore, 1) : 0.5;

    return {
      id: movie.id,
      title: movie.title,
      year: movie.year,
      genres: movie.genres,
      director: movie.director,
      runtime: movie.runtime,
      rating: movie.rating,
      overview: movie.overview,
      explanation: `A highly rated ${movie.genres.join("/")} film that aligns with your search for "${query}".`,
      posterColor: movie.posterColor,
      matchScore,
    };
  });
}
