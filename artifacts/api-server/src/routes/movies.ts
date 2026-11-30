import { Router, type IRouter } from "express";
import { recommendMovies } from "../lib/movieRecommender";
import { QUERY_SUGGESTIONS, ALL_GENRES } from "../lib/movieDatabase";
import { RecommendMoviesBody } from "@workspace/api-zod";
import { recommendRateLimiter } from "../middlewares/rateLimiter";

const router: IRouter = Router();

router.post("/movies/recommend", recommendRateLimiter, async (req, res): Promise<void> => {
  const parsed = RecommendMoviesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { query, limit } = parsed.data;

  if (!query.trim()) {
    res.status(400).json({ error: "Query cannot be empty" });
    return;
  }
  
  if (query.length > 500) {
    res.status(400).json({ error: "Query cannot exceed 500 characters" });
    return;
  }

  try {
    const movies = await recommendMovies(query.trim(), limit ?? 8);
    res.json({
      movies,
      query,
      totalFound: movies.length,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to generate movie recommendations");
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

router.get("/movies/suggestions", (_req, res): void => {
  res.json({ suggestions: QUERY_SUGGESTIONS });
});

router.get("/movies/genres", (_req, res): void => {
  res.json({ genres: ALL_GENRES });
});

export default router;
