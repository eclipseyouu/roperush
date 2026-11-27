Rope Rush — Seamless Tileable Background (updated prompt)

Куда класть текстуру:
- Файл: public/background/mine_tile.png
- Размер: 1920x1080 (или 512x270 fallback), pixel art, --tile бесшовно по горизонтали

Актуальный промпт (rich atmospheric teal cave):
A seamless tileable 2D pixel art background for a side-scrolling platformer game, dark cave or mine shaft theme. Deep textured dark teal and blue-green rough cave rock walls with organic aged shapes. Subtle bioluminescent tiny glowing teal/blue-green moss and crystal dots scattered. Weathered dark brown horizontal wooden support beams and arches integrated. Random subtle details like distant silhouette of minecart track, coil of rope, or pickaxe in lower corners integrated into rock face. Deep shadows with soft dark gradient towards center bottom (deep chasm), faint dust particles. Pixel art high depth detailed texture. Flat side-profile view. Must tile perfectly on horizontal axis for endless runner. Behind all gameplay elements. Negative: avoid bright grids, avoid obvious tiled patterns, avoid top-down, avoid solid black. Resolution 1920x1080

Код: src/render/Renderer.ts ensureBackgroundTile()/createMineTileCanvas()/drawMineBackground() — parallax 0.3, tileWidth динамически из naturalWidth, самый нижний z-index.
Если файла нет — используется процедурный фолбэк (teal palette, уже обновлён).
