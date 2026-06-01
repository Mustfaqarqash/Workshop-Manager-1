import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, partsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/parts", async (req, res): Promise<void> => {
  const { search, lowStock, compatibleModel, limit = "50", offset = "0" } = req.query as Record<string, string>;
  const lim = Math.min(parseInt(limit, 10), 200);
  const off = parseInt(offset, 10);

  const parts = await db
    .select()
    .from(partsTable)
    .where(
      search
        ? sql`(${partsTable.name} ILIKE ${`%${search}%`} OR ${partsTable.partNumber} ILIKE ${`%${search}%`})`
        : lowStock === "true"
        ? sql`${partsTable.quantityInStock} <= ${partsTable.minStock}`
        : undefined
    )
    .orderBy(partsTable.name)
    .limit(lim)
    .offset(off);

  res.json(parts.map(p => ({
    ...p,
    isLowStock: p.quantityInStock <= p.minStock,
    profitMargin: Number(p.buyPrice) > 0
      ? ((Number(p.sellPrice) - Number(p.buyPrice)) / Number(p.buyPrice)) * 100
      : 0,
  })));
});

router.post("/parts", async (req, res): Promise<void> => {
  const { name, partNumber, brand, compatibleModels = [], quantityInStock = 0, minStock = 5, buyPrice, sellPrice, supplierInfo } = req.body;

  if (!name || !partNumber || buyPrice == null || sellPrice == null) {
    res.status(400).json({ error: "name, partNumber, buyPrice, sellPrice are required" });
    return;
  }

  const [part] = await db.insert(partsTable).values({
    name, partNumber, brand,
    compatibleModels: compatibleModels as string[],
    quantityInStock: parseInt(String(quantityInStock), 10),
    minStock: parseInt(String(minStock), 10),
    buyPrice: String(buyPrice),
    sellPrice: String(sellPrice),
    supplierInfo,
  }).returning();

  res.status(201).json({
    ...part,
    isLowStock: part.quantityInStock <= part.minStock,
    profitMargin: Number(part.buyPrice) > 0
      ? ((Number(part.sellPrice) - Number(part.buyPrice)) / Number(part.buyPrice)) * 100
      : 0,
  });
});

router.get("/parts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const [part] = await db.select().from(partsTable).where(eq(partsTable.id, id)).limit(1);
  if (!part) {
    res.status(404).json({ error: "Part not found" });
    return;
  }
  res.json({
    ...part,
    isLowStock: part.quantityInStock <= part.minStock,
    profitMargin: Number(part.buyPrice) > 0
      ? ((Number(part.sellPrice) - Number(part.buyPrice)) / Number(part.buyPrice)) * 100
      : 0,
  });
});

router.patch("/parts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { name, partNumber, brand, compatibleModels, quantityInStock, minStock, buyPrice, sellPrice, supplierInfo } = req.body;

  const [updated] = await db.update(partsTable)
    .set({
      ...(name !== undefined && { name }),
      ...(partNumber !== undefined && { partNumber }),
      ...(brand !== undefined && { brand }),
      ...(compatibleModels !== undefined && { compatibleModels }),
      ...(quantityInStock !== undefined && { quantityInStock: parseInt(String(quantityInStock), 10) }),
      ...(minStock !== undefined && { minStock: parseInt(String(minStock), 10) }),
      ...(buyPrice !== undefined && { buyPrice: String(buyPrice) }),
      ...(sellPrice !== undefined && { sellPrice: String(sellPrice) }),
      ...(supplierInfo !== undefined && { supplierInfo }),
    })
    .where(eq(partsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Part not found" });
    return;
  }
  res.json({
    ...updated,
    isLowStock: updated.quantityInStock <= updated.minStock,
    profitMargin: Number(updated.buyPrice) > 0
      ? ((Number(updated.sellPrice) - Number(updated.buyPrice)) / Number(updated.buyPrice)) * 100
      : 0,
  });
});

router.delete("/parts/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(partsTable).where(eq(partsTable.id, id));
  res.sendStatus(204);
});

export default router;
