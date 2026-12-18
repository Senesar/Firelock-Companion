// Preview coordinates start at the top left. PDF coordinates start at the bottom left.
async function makeStandeePdf(pages, { includeKey = false, generated = new Date(), tokens, killTable, labelSheets, paper = 'letter' } = {}) {
  const pdf = await PDFLib.PDFDocument.create();
  const title = pages.length ? 'Standees' : tokens?.tiles.length ? 'Tokens' : labelSheets?.length ? 'Label sheets' : 'Kill table';
  pdf.setTitle(`Firelock 198X ${game.version} · ${title}`);
  pdf.setCreator('Firelock Standee Sheet Builder');
  pdf.setCreationDate(generated);
  pdf.setModificationDate(generated);
  const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
  const stamp = `Generated ${generated.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
  const images = new Map();
  for (const [pageIndex, source] of pages.entries()) {
    const page = pdf.addPage([source.width, source.height]);
    drawPdfStamp(page, font, `Standees ${pageIndex + 1} / ${pages.length}`, stamp);
    await Promise.all(source.slots.map(({ tile }) => {
      if (tile.proxy) return;
      if (!images.has(tile.id)) images.set(tile.id, embedArtwork(pdf, tile));
      return images.get(tile.id);
    }));
    for (const item of source.slots) {
      if (item.tile.proxy) {
        const y = source.height - item.y - item.h;
        const size = Math.min(11, (item.tile.w - 12) / font.widthOfTextAtSize(item.tile.proxy, 1));
        const textX = (item.tile.w - font.widthOfTextAtSize(item.tile.proxy, size)) / 2;
        const textY = (item.tile.h - size) / 2;
        page.drawRectangle({ x: item.x + .5, y: y + .5, width: item.w - 1, height: item.h - 1,
          borderColor: PDFLib.grayscale(.15), borderWidth: 1 });
        page.drawText(item.tile.proxy, {
          x: item.x + (item.rotated ? item.w - textY : textX),
          y: y + (item.rotated ? textX : textY),
          size, font, rotate: PDFLib.degrees(item.rotated ? 90 : 0),
        });
        continue;
      }
      page.drawImage(await images.get(item.tile.id), {
        x: item.x + (item.rotated ? item.w : 0),
        y: source.height - item.y - item.h,
        width: item.tile.w,
        height: item.tile.h,
        rotate: PDFLib.degrees(item.rotated ? 90 : 0),
      });
    }
  }
  if (includeKey) await appendUnitKeyAndLabels(pdf, pages, font, stamp);
  if (tokens?.tiles.length) await appendTokenPages(pdf, tokens, font, stamp);
  if (labelSheets?.length) await appendReadyLabelPages(pdf, labelSheets);
  if (killTable) await appendKillTable(pdf, killTable, paper, font, stamp);
  return pdf.save();
}

function drawPdfStamp(page, font, section, timestamp, y = 18) {
  const size = 7;
  const margin = PaperLayouts.margin;
  page.drawText(`Firelock 198X ${game.version}  |  ${section}`, { x: margin, y, font, size });
  page.drawText(timestamp, { x: page.getWidth() - margin - font.widthOfTextAtSize(timestamp, size), y, font, size });
}

function makeKeyRows(pages) {
  const pieces = pages.flatMap((page, sheet) => [...page.slots]
    .sort((a, b) => Math.abs(a.y - b.y) < .01 ? a.x - b.x : a.y - b.y)
    .map(({ tile }, index) => ({ tile, position: `${sheet + 1} / ${index + 1}` })));
  pieces.sort((a, b) => (a.tile.ordinal ?? 0) - (b.tile.ordinal ?? 0));
  const units = pieces.filter(({ tile }) => !tile.blind);
  const pairedUnits = new Set();
  const pairedBlinds = new Set();
  const isFactionBlind = ({ tile }) => tile.blind === 'faction';
  const blindOrder = [
    ...pieces.filter(piece => isFactionBlind(piece) && piece.tile.force),
    ...pieces.filter(piece => isFactionBlind(piece) && !piece.tile.force),
  ];
  for (const blind of blindOrder) {
    const { tile } = blind;
    const unit = units.find(piece => !pairedUnits.has(piece) && piece.tile.base === tile.base
      && piece.tile.faction === tile.faction
      && (!tile.force || piece.tile.force?.side === tile.force.side));
    if (unit) {
      pairedUnits.add(unit);
      pairedBlinds.add(blind);
    }
  }
  const forcePrefixes = { blue: 'BL', gray: 'GR' };
  const nextId = new Map();
  const rows = [];
  for (const piece of pieces) {
    if (pairedBlinds.has(piece)) continue;
    const { tile } = piece;
    const prefix = tile.blind && tile.blind !== 'dummy' ? 'B' : forcePrefixes[tile.force?.side] || game.factions[tile.faction].prefix;
    const number = (nextId.get(prefix) || 0) + 1;
    nextId.set(prefix, number);
    rows.push({ ...piece, id: `${prefix}${String(number).padStart(2, '0')}` });
  }
  return rows;
}

function drawFittedText(page, text, { x, y, width, font, size, centered = false, color }) {
  const measured = font.widthOfTextAtSize(text, size);
  const fitted = measured > width ? size * width / measured : size;
  const offset = centered ? (width - font.widthOfTextAtSize(text, fitted)) / 2 : 0;
  page.drawText(text, { x: x + offset, y, font, size: fitted, color });
}

async function appendUnitKeyAndLabels(pdf, sheets, font, stamp) {
  const bold = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
  const lightGray = PDFLib.grayscale(.88);
  const rows = makeKeyRows(sheets);
  const [width, height] = PaperLayouts.sizes.letter;
  const margin = 36;
  const rowsPerPage = 40;
  const sections = new Map();
  const hasForces = rows.some(row => row.tile.force);
  for (const row of rows) {
    const section = row.tile.force?.label || (hasForces ? 'Unassigned pieces' : '');
    if (!sections.has(section)) sections.set(section, []);
    sections.get(section).push(row);
  }
  let keyPage = 0;
  for (const [section, sectionRows] of sections) {
    for (let start = 0; start < sectionRows.length; start += rowsPerPage) {
      const page = pdf.addPage([width, height]);
      page.drawText('Unit key', { x: margin, y: height - 49, font: bold, size: 20 });
      if (section) drawFittedText(page, section, { x: margin, y: height - 69, width: width - 2 * margin, font: bold, size: 12 });
      page.drawText('Use the same ID on the unit and its blind.', { x: margin, y: height - 87, font, size: 9 });
      page.drawText('Count cutouts from the top left, one row at a time.', { x: margin, y: height - 101, font, size: 9 });
      const columns = [margin + 6, 94, 347, 446, 514];
      const headers = ['ID', 'Unit', 'Faction', 'Base (mm)', 'Sheet / cutout'];
      page.drawRectangle({ x: margin, y: height - 130, width: width - 2 * margin, height: 17, color: lightGray });
      headers.forEach((header, index) => page.drawText(header, { x: columns[index], y: height - 125, font: bold, size: 9 }));
      sectionRows.slice(start, start + rowsPerPage).forEach(({ id, tile, position }, index) => {
        const y = height - 143 - index * 15;
        [id, tile.name, tile.faction, `40 × ${tile.base}`, position].forEach((text, column) => {
          const end = columns[column + 1] ?? width - margin;
          drawFittedText(page, text, { x: columns[column], y, width: end - columns[column] - 5, font: column === 0 ? bold : font, size: 9 });
        });
        page.drawLine({ start: { x: margin, y: y - 4 }, end: { x: width - margin, y: y - 4 }, thickness: .35, color: lightGray });
      });
      drawPdfStamp(page, font, `Unit key ${++keyPage}`, stamp);
    }
  }

  const ptPerMm = 72 / 25.4;
  const unitWidth = 30 * ptPerMm;
  const idWidth = 16 * ptPerMm;
  const labelHeight = 7 * ptPerMm;
  const pairGap = 1.2 * ptPerMm;
  const rowGap = .6 * ptPerMm;
  const pairsPerPage = 90;
  const stockWidth = 189;
  const stockHeight = 72;
  const pairWidth = unitWidth + pairGap + idWidth;
  const stockInsetX = (stockWidth - pairWidth) / 2;
  const stockInsetY = (stockHeight - 3 * labelHeight - 2 * rowGap) / 2;
  const labelBorder = PDFLib.grayscale(.53);

  function label(page, x, y, w, title, detail, size) {
    page.drawRectangle({ x, y, width: w, height: labelHeight, borderWidth: .35, borderColor: labelBorder });
    drawFittedText(page, title, { x: x + 2, y: y + 10.5, width: w - 4, font: bold, size, centered: true });
    drawFittedText(page, detail, { x: x + 2, y: y + 3.2, width: w - 4, font, size: 6.1, centered: true });
  }

  for (let start = 0; start < rows.length; start += pairsPerPage) {
    const page = pdf.addPage([width, height]);
    drawPdfStamp(page, font, `Avery 5160 ID labels ${start / pairsPerPage + 1}`, stamp, height - 24);
    rows.slice(start, start + pairsPerPage).forEach(({ id, tile }, index) => {
      const stock = Math.floor(index / 3);
      const stockX = 13.5 + (stock % 3) * 198;
      const stockY = height - 36 - (Math.floor(stock / 3) + 1) * stockHeight;
      const x = stockX + stockInsetX;
      const y = stockY + stockInsetY + (2 - index % 3) * (labelHeight + rowGap);
      const affiliation = tile.force?.name || tile.faction;
      if (!tile.blind) label(page, x, y, unitWidth, tile.name, `${id} / ${affiliation}`, 7.3);
      label(page, x + unitWidth + pairGap, y, idWidth, id, affiliation, 8.1);
    });
  }
}
