const pointsPerMm = 72 / 25.4;
const inchStock = (paper, shape, cols, rows, w, h, left, top, stepX, stepY) =>
  ({ paper, shape, cols, rows, w: w * 72, h: h * 72, left: left * 72, top: top * 72, stepX: stepX * 72, stepY: stepY * 72 });
const tokenStock = {
  paper: { name: 'Plain paper / full-sheet sticker paper' },
  '94500': { name: 'Avery Presta 94500 · 1 in round', ...inchStock('letter', 'circle', 6, 8, 1, 1, .625, .625, 1.25, 1.25) },
  '97197': { name: 'Avery Presta 97197 · 1 in square', ...inchStock('letter', 'square', 6, 8, 1, 1, .625, .625, 1.25, 1.25) },
  '94504': { name: 'Avery Presta 94504 · ¾ in round', ...inchStock('letter', 'circle', 8, 10, .75, .75, .375, .625, 1, 1) },
  '94102': { name: 'Avery Presta 94102 · ¾ in square', ...inchStock('letter', 'square', 8, 10, .75, .75, .375, .625, 1, 1) },
  st5569: { name: 'OnlineLabels ST5569 · ¾ in round', ...inchStock('letter', 'circle', 9, 12, .75, .75, .625, .65625, .8125, .8125) },
  'ol1025': { name: 'OnlineLabels OL1025 · 1 in round', ...inchStock('letter', 'circle', 7, 9, 1, 1, .375, .5, 1.125, 1.125) },
  st6095: { name: 'OnlineLabels ST6095 · 2 in round', ...inchStock('letter', 'circle', 3, 4, 2, 2, .625, .6, 2.625, 2.6) },
  '5160': { name: 'Avery 5160 / 8160 · 2⅝ × 1 in', ...inchStock('letter', 'square', 3, 10, 2.625, 1, .1875, .5, 2.75, 1) },
  '5163': { name: 'Avery 5163 / 8163 · 4 × 2 in', ...inchStock('letter', 'square', 2, 5, 4, 2, .15625, .5, 4.1875, 2) },
  '5167': { name: 'Avery 5167 / 8167 · 1¾ × ½ in', ...inchStock('letter', 'square', 4, 20, 1.75, .5, .3, .5, 2.05, .5) },
  custom: { name: 'Custom label sheet' },
};

function labelPositions(stock) {
  const [width, height] = PaperLayouts.sizes[stock.paper];
  const { cols, rows, left, top, stepX, stepY, w, h, shape } = stock;
  if (![cols, rows].every(n => Number.isInteger(n) && n > 0)
      || ![w, h, stepX, stepY, left, top].every(Number.isFinite)
      || left < 0 || top < 0 || Math.min(w, h) < 5 * pointsPerMm
      || (cols > 1 && stepX < w) || (rows > 1 && stepY < h)
      || left + (cols - 1) * stepX + w > width + .02
      || top + (rows - 1) * stepY + h > height + .02) {
    throw new Error('Label dimensions and spacing must fit on the selected paper.');
  }
  return Array.from({ length: cols * rows }, (_, i) => ({
    x: left + (i % cols) * stepX, y: height - top - Math.floor(i / cols) * stepY - h,
    w, h, shape,
  }));
}

function drawToken(page, tile, box, image) {
  const { x, y, w, h, shape } = box;
  const diameter = Math.min(w, h);
  const centerX = x + w / 2;
  const centerY = y + h / 2;
  if (box.cut && tile.base) {
    page.drawImage(image, { x, y, width: w, height: h });
    drawUtilityCutLine(page, box);
    return;
  }
  const padding = box.cut ? 0 : 2;
  const inscribed = shape === 'circle' && tile.labelArt !== 'circle' ? diameter * .7071 : diameter;
  const areaWidth = (shape === 'circle' ? inscribed : tile.base ? w : diameter) - 2 * padding;
  const areaHeight = (shape === 'circle' ? inscribed : h) - 2 * padding;
  const size = image.scaleToFit(areaWidth, areaHeight);
  page.drawImage(image, { x: centerX - size.width / 2, y: centerY - size.height / 2, ...size });
  if (box.cut) drawUtilityCutLine(page, box);
  if (box.cut && shape === 'circle') page.drawCircle({ x: centerX, y: centerY, size: diameter / 2, borderWidth: .45, borderColor: PDFLib.grayscale(.55) });
}

function drawUtilityCutLine(page, box) {
  page.drawRectangle({ x: box.x + .2, y: box.y + .2, width: box.w - .4, height: box.h - .4, borderWidth: .4, borderColor: PDFLib.grayscale(.35) });
}

// Use the same grouping for sticker sheets, PDF cut lines and cutter SVGs.
// Keep built-in order within a faction so numbered markers stay sequential.
function orderedMarkers(tiles) {
  const kind=t=>t.base?'base':t.labelArt||'circle';
  return [...tiles].sort((a,b)=>(b.base||0)-(a.base||0)||
    kind(a).localeCompare(kind(b))||numericOrder.compare(a.faction||'',b.faction||''));
}

function tokenLayouts({tiles,diameter,paper}) {
  const fullSize = orderedMarkers(tiles).map(tile => ({
    ...tile, w: (tile.base ? 40 : diameter)*pointsPerMm, h:(tile.base || diameter)*pointsPerMm
  }));
  return PaperLayouts.arrangeTokens(fullSize,paper);
}

async function appendTokenPages(pdf, settings, font, stamp) {
  const { tiles, stock, first, paper, diameter } = settings;
  const images = new Map();
  for (const tile of tiles) {
    if (!images.has(tile.id)) images.set(tile.id, await embedArtwork(pdf, tile));
  }
  if (!stock.shape) {
    const pages = tokenLayouts(settings);
    for (const [i, source] of pages.entries()) {
      const page = pdf.addPage([source.width, source.height]);
      drawPdfStamp(page, font, `Tokens ${i + 1} / ${pages.length} · Thanks to Walesgrey`, stamp);
      for (const slot of source.slots) {
        // Rotate the artwork with the cut line when a long marker is packed sideways.
        const box = { x: slot.x, y: source.height - slot.y - slot.h, w: slot.w, h: slot.h, shape: slot.tile.base ? 'square' : slot.tile.labelArt || 'circle', cut: true };
        if (slot.rotated && slot.tile.base) {
          page.drawImage(images.get(slot.tile.id), { x: box.x + box.w, y: box.y, width: slot.tile.w, height: slot.tile.h, rotate: PDFLib.degrees(90) });
          drawUtilityCutLine(page, box);
        } else drawToken(page, slot.tile, box, images.get(slot.tile.id));
      }
    }
    return;
  }
  const ordered=orderedMarkers(tiles);
  const positions = labelPositions(stock);
  let start = 0;
  let offset = first - 1;
  while (start < tiles.length) {
    const page = pdf.addPage(PaperLayouts.sizes[stock.paper]);
    for (const position of positions.slice(offset)) {
      if (start >= tiles.length) break;
      const tile = ordered[start++];
      drawToken(page, tile, position, images.get(tile.id));
    }
    offset = 0;
  }
}

async function appendReadyLabelPages(pdf, pages) {
  for (const artwork of pages) {
    const [width, height] = PaperLayouts.sizes.letter;
    const page = pdf.addPage([width, height]);
    page.drawImage(await embedArtwork(pdf, artwork), { x: 0, y: 0, width, height });
  }
}

async function appendKillTable(pdf, table, paper, font, stamp) {
  const [short, long] = PaperLayouts.sizes[paper];
  const page = pdf.addPage([long, short]);
  const image = await embedArtwork(pdf, table);
  const size = image.scaleToFit(long - 36, short - 74);
  page.drawImage(image, { x: (long - size.width) / 2, y: (short - size.height) / 2 + 8, ...size });
  const credit = 'Thanks to Optimore for creating the color-coded kill table.';
  const creditSize = 9;
  page.drawText(credit, { x: (long - font.widthOfTextAtSize(credit, creditSize)) / 2, y: 32, font, size: creditSize });
  drawPdfStamp(page, font, 'Color kill table', stamp);
}
