import express from "express";
import cors from "cors";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// ESM-safe __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Where your products.json lives (same folder as server.js)
const DB_PATH = path.join(__dirname, "products.json");

app.use(cors());
app.use(express.json());

// Read products.json each request (simple + always fresh)
async function readProducts() {
  const raw = await fs.readFile(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

// Root route so you don't see "Cannot GET /"
app.get("/", (_req, res) => {
  res.send("✅ API is running. Try GET /api/products");
});

// GET /api/products?search=&category=&minPrice=&maxPrice=&brand=Sony,Apple
app.get("/api/products", async (req, res) => {
  try {
    const {
      search = "",
      category = "",
      minPrice = "0",
      maxPrice = "",
      brand = ""
    } = req.query;

    const s = String(search).toLowerCase().trim();
    const cat = String(category).toLowerCase().trim();
    const min = Number(minPrice);
    const max = maxPrice === "" ? Number.POSITIVE_INFINITY : Number(maxPrice);

    // brand can be comma-separated: "Sony,Apple"
    const brands =
      String(brand).trim() === ""
        ? []
        : String(brand)
            .split(",")
            .map((b) => b.trim().toLowerCase())
            .filter(Boolean);

    const list = await readProducts();

    const filtered = list.filter((p) => {
      const title = String(p.title ?? p.name ?? "").toLowerCase();
      const pcat = String(p.category ?? "").toLowerCase();
      const pbrand = String(p.brand ?? "").toLowerCase();
      const pprice = Number(p.price) || 0;

      const matchSearch = !s || title.includes(s);
      const matchCat = !cat || pcat === cat;
      const matchBrand = brands.length === 0 || brands.includes(pbrand);
      const matchPrice =
        pprice >= (Number.isFinite(min) ? min : 0) &&
        pprice <= (Number.isFinite(max) ? max : Number.MAX_SAFE_INTEGER);

      return matchSearch && matchCat && matchBrand && matchPrice;
    });

    res.json(filtered);
  } catch (err) {
    console.error("GET /api/products failed:", err);
    res.status(500).json({ message: "Failed to load products" });
  }
});

// GET /api/products/:id
app.get("/api/products/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const list = await readProducts();
    const product = list.find((p) => Number(p.id) === id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    console.error("GET /api/products/:id failed:", err);
    res.status(500).json({ message: "Failed to load product" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 API running at http://localhost:${PORT}`);
  console.log(`🔎 Try: http://localhost:${PORT}/api/products`);
});
