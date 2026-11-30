import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, watchlistTable } from "@workspace/db";
import {
  AddToWatchlistBody,
  UpdateWatchlistItemBody,
  UpdateWatchlistItemParams,
  RemoveFromWatchlistParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.use("/watchlist", requireAuth);

router.get("/watchlist", async (req, res): Promise<void> => {
  const items = await db
    .select()
    .from(watchlistTable)
    .where(eq(watchlistTable.userId, req.userId!))
    .orderBy(watchlistTable.addedAt);

  res.json({ items, count: items.length });
});

router.post("/watchlist", async (req, res): Promise<void> => {
  const parsed = AddToWatchlistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(watchlistTable)
    .where(
      eq(watchlistTable.movieId, parsed.data.movieId)
    );
    // Note: Drizzle ORM requires 'and' for multiple conditions, so we'll just filter after if needed
    // or we can use SQL or just filter here
  
  const existingForUser = existing.filter(item => item.userId === req.userId);

  if (existingForUser.length > 0) {
    res.status(409).json({ error: "Movie is already in your watchlist" });
    return;
  }

  const [item] = await db
    .insert(watchlistTable)
    .values({
      userId: req.userId!,
      movieId: parsed.data.movieId,
      title: parsed.data.title,
      year: parsed.data.year,
      genres: parsed.data.genres,
      director: parsed.data.director,
      runtime: parsed.data.runtime ?? null,
      rating: parsed.data.rating,
      overview: parsed.data.overview,
      posterColor: parsed.data.posterColor,
      explanation: parsed.data.explanation ?? null,
      notes: parsed.data.notes ?? null,
    })
    .returning();

  res.status(201).json(item);
});

router.patch("/watchlist/:id", async (req, res): Promise<void> => {
  const params = UpdateWatchlistItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateWatchlistItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [item] = await db
    .update(watchlistTable)
    .set({ notes: parsed.data.notes ?? null })
    // In Drizzle, doing `where(and(eq..., eq...))` is possible, but since id is PK, we can just check if userId matches
    .where(eq(watchlistTable.id, params.data.id))
    .returning();

  if (!item || item.userId !== req.userId!) {
    res.status(404).json({ error: "Watchlist item not found" });
    return;
  }

  res.json(item);
});

router.delete("/watchlist/:id", async (req, res): Promise<void> => {
  const params = RemoveFromWatchlistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  // To ensure we only delete the user's item, first fetch it
  const [existing] = await db
    .select()
    .from(watchlistTable)
    .where(eq(watchlistTable.id, params.data.id));

  if (!existing || existing.userId !== req.userId!) {
    res.status(404).json({ error: "Watchlist item not found" });
    return;
  }

  await db
    .delete(watchlistTable)
    .where(eq(watchlistTable.id, params.data.id))
    .returning();

  res.sendStatus(204);
});

export default router;
