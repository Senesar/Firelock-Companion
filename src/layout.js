const PaperLayouts = (() => {
  const sizes = { letter: [612, 792], a4: [595.276, 841.89] };
  const margin = 18;
  const bottomMargin = 28;
  const gap = 0;
  const tolerance = 0.0001;

  function overlaps(a, b) {
    return a.x < b.x + b.w - tolerance && a.x + a.w > b.x + tolerance &&
      a.y < b.y + b.h - tolerance && a.y + a.h > b.y + tolerance;
  }

  function contains(a, b) {
    return a.x <= b.x + tolerance && a.y <= b.y + tolerance &&
      a.x + a.w >= b.x + b.w - tolerance && a.y + a.h >= b.y + b.h - tolerance;
  }

  function splitSpaces(spaces, used) {
    const remainder = [];
    for (const rect of spaces) {
      if (!overlaps(rect, used)) {
        remainder.push(rect);
        continue;
      }
      const right = rect.x + rect.w;
      const bottom = rect.y + rect.h;
      const usedRight = used.x + used.w;
      const usedBottom = used.y + used.h;
      if (used.x > rect.x) remainder.push({ ...rect, w: used.x - rect.x });
      if (used.y > rect.y) remainder.push({ ...rect, h: used.y - rect.y });
      if (usedRight < right) remainder.push({ ...rect, x: usedRight, w: right - usedRight });
      if (usedBottom < bottom) remainder.push({ ...rect, y: usedBottom, h: bottom - usedBottom });
    }
    return remainder.filter((rect, i) => !remainder.some((other, j) =>
      i !== j && contains(other, rect) && (!contains(rect, other) || j < i)
    ));
  }

  function compare(a, b) {
    for (let i = 0; i < a.length; i++) {
      if (Math.abs(a[i] - b[i]) > tolerance) return a[i] - b[i];
    }
    return 0;
  }

  function fit(tile, spaces, method, rotations) {
    let best;
    for (const rect of spaces) {
      for (const rotated of rotations) {
        const w = (rotated ? tile.h : tile.w) + gap;
        const h = (rotated ? tile.w : tile.h) + gap;
        const widthLeft = rect.w - w;
        const heightLeft = rect.h - h;
        if (widthLeft < -tolerance || heightLeft < -tolerance) continue;
        const short = Math.min(widthLeft, heightLeft);
        const long = Math.max(widthLeft, heightLeft);
        const areaLeft = rect.w * rect.h - w * h;
        const scores = {
          short: [short, long, rect.y, rect.x],
          area: [areaLeft, short, rect.y, rect.x],
          top: [rect.y + h, rect.x, short, long],
        };
        const score = scores[method];
        if (!best || compare(score, best.score) < 0) {
          best = { x: rect.x, y: rect.y, w, h, rotated, score };
        }
      }
    }
    return best;
  }

  function pack(tiles, width, height, method, rotations) {
    const pages = [];
    // A space narrower than every piece can never be used, even after rotation.
    const minimum = tiles.reduce((size, tile) => Math.min(size, tile.w, tile.h), Infinity);
    const openPages = new Set();
    const openSpace = { x: margin, y: margin, w: width - 2 * margin + gap, h: height - margin - bottomMargin + gap };
    for (const tile of tiles) {
      let page, slot;
      for (const candidate of openPages) {
        slot = fit(tile, candidate.spaces, method, rotations);
        if (slot) {
          page = candidate;
          break;
        }
      }
      if (!page) {
        page = { width, height, slots: [], spaces: [openSpace] };
        pages.push(page);
        openPages.add(page);
        slot = fit(tile, page.spaces, method, rotations);
        if (!slot) throw new Error('A standee will not fit inside the selected print area.');
      }
      const { x, y, w, h, rotated } = slot;
      page.slots.push({ tile, x, y, w: w - gap, h: h - gap, rotated });
      page.spaces = splitSpaces(page.spaces, slot).filter(space =>
        Math.min(space.w, space.h) + tolerance >= minimum);
      if (!page.spaces.length) openPages.delete(page);
    }
    return pages.map(({ width, height, slots }) => ({ width, height, slots }));
  }

  // Token sheets keep their artwork upright, regardless of standee settings.
  function arrangeTokens(tiles, paper) {
    // Only stack complete strips. Never fill the end of a wreck row with
    // smaller counters. Try both paper orientations without rotating artwork.
    const [w,h]=sizes[paper];
    let best,rank;
    for(const [width,height] of [[w,h],[h,w]]) {
      const pages=[];
      let page,y;
      for(const row of tokenStrips(tiles,width)) {
        if(!page||y+row[0].h>height-bottomMargin+tolerance) {
          page={width,height,slots:[]};
          pages.push(page);
          y=margin;
        }
        let x=margin;
        for(const tile of row) {
          page.slots.push({tile,x,y,w:tile.w,h:tile.h,rotated:false});
          x+=tile.w;
        }
        y+=row[0].h;
      }
      const candidate=score(pages);
      if(!best||compare(candidate,rank)<0) {best=pages;rank=candidate;}
    }
    return best;
  }

  function tokenStrips(tiles,width) {
    const rows=[];
    let used=0,previous;
    for(const tile of tiles) {
      const kind=tile.base?'base':tile.labelArt||'circle';
      const key=[kind,tile.w,tile.h].join('/');
      if(key!==previous||used+tile.w>width-2*margin+tolerance) {
        rows.push([]);
        used=0;
        previous=key;
      }
      rows[rows.length-1].push(tile);
      used+=tile.w;
    }
    return rows;
    // Keep each strip one size. Never fill gaps beside wrecks with small markers.
    const sorted = [...tiles].sort((a,b) => b.h-a.h || b.w-a.w ||
      String(a.faction).localeCompare(String(b.faction)) || String(a.id).localeCompare(String(b.id)));
    const [w,h] = sizes[paper];
    const portrait = straightRows(sorted,w,h,false,true);
    const landscape = straightRows(sorted,h,w,false,true);
    return landscape.length < portrait.length ? landscape : portrait;
  }

  // Retain only the winner. Prefer fewer sheets, then shared cuts and faction runs.
  function arrange(tiles, paper, orientation, compact = false) {
    let best, bestScore;
    function consider(pages) {
      const rank = score(pages);
      if (!best || compare(rank, bestScore) < 0) {
        best = pages;
        bestScore = rank;
      }
    }
    const [width, height] = sizes[paper];
    const directions = {
      portrait: [[width, height]],
      landscape: [[height, width]],
      auto: [[height, width], [width, height]],
    };
    const byFaction = (a, b) => a.faction.localeCompare(b.faction) || a.ordinal - b.ordinal;
    const sorted = [...tiles].sort((a, b) => b.w - a.w || byFaction(a, b));
    const orders = compact ? [sorted, [...tiles].sort(byFaction), [...sorted].reverse()] : [];
    for (const [w, h] of directions[orientation]) {
      consider(straightRows(sorted, w, h, false));
      consider(straightRows(sorted, w, h, true));
      for (const order of orders) {
        for (const method of ['top', 'area', 'short']) {
          consider(pack(order, w, h, method, [false, true]));
        }
      }
    }
    return best;
  }

  // Pair long and short pieces when a landscape row can take both.
  function rowOrder(sorted, availableWidth) {
    const large = sorted.filter(tile => tile.base === 60);
    const small = sorted.filter(tile => tile.base === 40);
    const pairs = Math.min(large.length, small.length);
    if (!pairs || large.length + small.length !== sorted.length ||
        large[0].w + small[0].w > availableWidth + tolerance) return sorted;
    const order = [];
    for (let i = 0; i < pairs; i++) order.push(large[i], small[i]);
    return order.concat(large.slice(pairs), small.slice(pairs));
  }

  function straightRows(sorted, width, height, rotated, tokens = false) {
    const pages = [];
    const order = rotated || tokens ? sorted : rowOrder(sorted, width - 2 * margin);
    let lastWidth, page, x = margin, y = margin, rowHeight = 0;
    for (const tile of order) {
      const w = rotated ? tile.h : tile.w;
      const h = rotated ? tile.w : tile.h;
      if ((tokens && lastWidth && lastWidth !== w) || x + w > width - margin + tolerance || (rowHeight && Math.abs(rowHeight - h) > tolerance)) {
        y += rowHeight;
        x = margin;
      }
      if (!page || y + h > height - bottomMargin + tolerance) {
        page = { width, height, slots: [] };
        pages.push(page);
        x = y = margin;
      }
      page.slots.push({ tile, x, y, w, h, rotated });
      x += w;
      lastWidth = w;
      rowHeight = h;
    }
    return pages;
  }

  function score(pages) {
    let cuts = 0, blocks = 0;
    for (const page of pages) {
      const edges = new Set();
      let last;
      for (const slot of page.slots) {
        edges.add('x' + (slot.x + slot.w).toFixed(2));
        edges.add('y' + (slot.y + slot.h).toFixed(2));
        if (last !== slot.tile.faction) blocks++;
        last = slot.tile.faction;
      }
      cuts += edges.size;
    }
    return [pages.length, cuts + blocks * 0.5, blocks];
  }

  function canPlace(page, item, desired) {
    const bounds = { x: margin, y: margin, w: page.width - 2 * margin, h: page.height - margin - bottomMargin };
    const buffer = { ...desired, w: desired.w + gap, h: desired.h + gap };
    return contains(bounds, desired) && !page.slots.some(other => other !== item &&
      overlaps(buffer, { ...other, w: other.w + gap, h: other.h + gap })
    );
  }

  return { arrange, arrangeTokens, canPlace, sizes, margin, bottomMargin };
})();

