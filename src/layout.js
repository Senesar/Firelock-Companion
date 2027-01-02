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
        // Only the active heuristic needs a score in this hot loop.
        const score = method==='short' ? [short,long,rect.y,rect.x] :
          method==='area' ? [areaLeft,short,rect.y,rect.x] : [rect.y+h,rect.x,short,long];
        if (!best || compare(score, best.score) < 0) {
          best = { x: rect.x, y: rect.y, w, h, rotated, score };
        }
      }
    }
    return best;
  }

  function pack(tiles, width, height, method, rotations, limit) {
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
        // Pages are append-only. A strictly larger result cannot win on cuts.
        if (pages.length >= limit) return;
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
      const rows=tokenStrips(tiles,width);
      let pages=placeStrips(rows,width,height,false);
      // Keep normal reading order unless an earlier sheet can absorb enough
      // whole strips to eliminate a page. No row ever changes cut geometry.
      if(pages.length>1) {
        const filled=placeStrips(rows,width,height,true);
        if(filled.length<pages.length) pages=filled;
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
  }

  function placeStrips(rows,width,height,fill) {
    const pages=[],bottom=[],cursor=new Map();
    for(const row of rows) {
      const h=row[0].h;
      // Remaining space only decreases. Never rescan a rejected sheet for
      // the same height, even on very large token orders.
      let i=fill?(cursor.get(h)??0):Math.max(0,pages.length-1);
      while(i<pages.length && bottom[i]+h>height-bottomMargin+tolerance) i++;
      if(i===pages.length) {
        pages.push({width,height,slots:[]});
        bottom.push(margin);
      }
      if(fill) cursor.set(h,i);
      let x=margin;
      for(const tile of row) {
        pages[i].slots.push({tile,x,y:bottom[i],w:tile.w,h:tile.h,rotated:false});
        x+=tile.w;
      }
      bottom[i]+=h;
    }
    return pages;
  }

  // Retain only the winner. Prefer fewer sheets, then shared cuts and faction runs.
  function arrange(tiles, paper, orientation, compact = false) {
    let best, bestScore;
    function consider(pages) {
      if (!pages || (best && pages.length>best.length)) return;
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
    const orders = [];
    if (compact) {
      // Geometry and faction determine placement and score. A tied repeat
      // always loses to the first order, even with different unit IDs.
      const candidates=[sorted,[...tiles].sort(byFaction),[...sorted].reverse()];
      // Try equal-height bands on mixed bases. Bound extra work for bulk jobs.
      if(tiles.length<=150 && sorted.some(tile=>tile.h!==sorted[0].h))
        candidates.push([...sorted].sort((a,b)=>b.h-a.h));
      for (const order of candidates) {
        if (!orders.some(prior=>prior.every((t,i)=>t.w===order[i].w &&
          t.h===order[i].h && t.faction===order[i].faction))) orders.push(order);
      }
    }
    for (const [w, h] of directions[orientation]) {
      consider(straightRows(sorted, w, h, false));
      consider(straightRows(sorted, w, h, true));
      if(compact && orders.length>1 && sorted.length<=150)
        consider(straightRows([...sorted].sort((a,b)=>a.w-b.w),w,h,true));
      for (const order of orders) {
        for (const method of ['top', 'area', 'short']) {
          consider(pack(order, w, h, method, [false, true], best.length));
        }
      }
    }
    // Extend the preceding right column without opening gaps in full strips.
    if(!compact) for(const {slots} of best) {
      if(slots.length<3) continue;
      const [left,right,last]=slots.slice(-3);
      if(left.y===right.y && last.y>right.y && last.x===margin &&
          Math.abs(right.w-last.w)<tolerance && right.h===last.h) last.x=right.x;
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

  function straightRows(sorted, width, height, rotated) {
    const pages = [];
    const order = rotated ? sorted : rowOrder(sorted, width - 2 * margin);
    let page, x = margin, y = margin, rowHeight = 0;
    for (const tile of order) {
      const w = rotated ? tile.h : tile.w;
      const h = rotated ? tile.w : tile.h;
      if (x + w > width - margin + tolerance || (rowHeight && Math.abs(rowHeight - h) > tolerance)) {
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

