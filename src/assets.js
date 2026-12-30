// Both distributions use the same asset identifiers. Offline data is
// decoded on demand, so startup never parses a catalog full of base64.
function assetSource(url) {
  const embedded = document.getElementById(url);
  if (!embedded) return url;
  const type = url.endsWith('.webp') ? 'webp' : 'jpeg';
  return 'data:image/' + type + ';base64,' + embedded.textContent;
}

function artworkSource(tile) {
  if (tile.artUrl) return assetSource(tile.artUrl);
  return `data:image/${tile.png ? 'png' : 'jpeg'};base64,${tile.art}`;
}

async function embedArtwork(pdf, tile) {
  const ink = printJobs.get(pdf)?.ink;
  if (ink === "gray" || ink === "draft") return embedPrintVariant(pdf,tile,ink);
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

// Process a single image at its original resolution. Color jobs keep the source bytes.
async function embedPrintVariant(pdf, tile, ink) {
  const image = new Image();
  image.src = artworkSource(tile);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  try {
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0);
    const pixels = ctx.getImageData(0,0,canvas.width,canvas.height);
    const data = pixels.data;
    for (let i=0;i<data.length;i+=4) {
      if (ink === 'gray') data[i]=data[i+1]=data[i+2]=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
      else for (let j=i;j<i+3;j++) data[j]=255-(255-data[j])*.7;
    }
    ctx.putImageData(pixels,0,0);
    const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',.94));
    if (!blob) throw Error('Could not prepare artwork for printing.');
    return pdf.embedJpg(await blob.arrayBuffer());
  } finally {
    canvas.width = canvas.height = 0;
  }
}
