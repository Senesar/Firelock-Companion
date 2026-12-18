// Both distributions use the same asset identifiers. Offline data is
// decoded on demand, so startup never parses a catalog full of base64.
function assetSource(url) {
  const embedded = document.getElementById(url);
  return embedded ? 'data:image/jpeg;base64,' + embedded.textContent : url;
}

function artworkSource(tile) {
  if (tile.artUrl) return assetSource(tile.artUrl);
  return `data:image/${tile.png ? 'png' : 'jpeg'};base64,${tile.art}`;
}

async function embedArtwork(pdf, tile) {
  let data = tile.art;
  if (tile.artUrl) {
    const embedded = document.getElementById(tile.artUrl);
    if (embedded) return pdf.embedJpg(embedded.textContent);
    const response = await fetch(tile.artUrl);
    if (!response.ok) throw new Error(`Cannot load ${tile.name || tile.artUrl} (HTTP ${response.status}).`);
    data = await response.arrayBuffer();
  }
  return tile.png ? pdf.embedPng(data) : pdf.embedJpg(data);
}
