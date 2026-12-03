// Path finding for scripted walkers (shoppers, customers, staff). Pure
// geometry with no DOM, so node tests can load it. Points and polygons are
// stage percent, [x, y]; distances are measured in screen space (y scaled by
// the stage's height over width) so a margin is the same size every way.
(function () {
  const AA = (window.AA = window.AA || {});
  const aspect = 768 / 1376;
  const tiny = 1e-6;

  function inside(poly, x, y) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        hit = !hit;
      }
    }
    return hit;
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, (ay - by) * aspect);
  }

  // Screen-space copy of a point.
  function scr(p) {
    return [p[0], p[1] * aspect];
  }

  function side(a, b, c) {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }

  // True when segments ab and cd cross or touch.
  function crosses(a, b, c, d) {
    const d1 = side(c, d, a);
    const d2 = side(c, d, b);
    const d3 = side(a, b, c);
    const d4 = side(a, b, d);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
      ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }

  // Distance from point p to segment ab, all in screen space.
  function pointSeg(p, a, b) {
    const vx = b[0] - a[0];
    const vy = b[1] - a[1];
    const len = vx * vx + vy * vy;
    const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / len)) : 0;
    return Math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vy * t);
  }

  function segSeg(a, b, c, d) {
    if (crosses(a, b, c, d)) {
      return 0;
    }
    return Math.min(pointSeg(a, c, d), pointSeg(b, c, d), pointSeg(c, a, b), pointSeg(d, a, b));
  }

  // How close the segment from a to b (stage percent) comes to a polygon:
  // 0 when it enters it.
  function gap(poly, a, b) {
    if (inside(poly, a[0], a[1]) || inside(poly, b[0], b[1])) {
      return 0;
    }
    const sa = scr(a);
    const sb = scr(b);
    let best = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
      best = Math.min(best, segSeg(sa, sb, scr(poly[j]), scr(poly[i])));
    }
    return best;
  }

  function pointGap(poly, p) {
    return gap(poly, p, p);
  }

  // How far a point stands from each block (0 when inside one).
  function gaps(scene, p) {
    return scene.blocks.map((poly) => {
      return pointGap(poly, p);
    });
  }

  // True when a walker can go straight from a to b. A block that holds
  // either end is ignored (walking into the chair you sit on), and a block
  // the walker already stands close to only has to be kept that far away.
  // Both ends on the floor means the whole line must stay on it. `ga` and
  // `gb` are gaps() of the two ends, when already known.
  function open(scene, a, b, clearance, ga, gb) {
    const floor = scene.floor;
    if (floor && inside(floor, a[0], a[1]) && inside(floor, b[0], b[1])) {
      const sa = scr(a);
      const sb = scr(b);
      for (let i = 0, j = floor.length - 1; i < floor.length; j = i, i += 1) {
        if (crosses(sa, sb, scr(floor[j]), scr(floor[i]))) {
          return false;
        }
      }
    }
    const fromA = ga || gaps(scene, a);
    const fromB = gb || gaps(scene, b);
    return scene.blocks.every((poly, k) => {
      if (!fromA[k] || !fromB[k]) {
        return true;
      }
      const need = Math.min(clearance, fromA[k], fromB[k]);
      const g = gap(poly, a, b);
      return g > 0 && g >= need - tiny;
    });
  }

  // The outward corners of a polygon, pushed out so they sit `off` away
  // from both walls that meet there. Inward (reflex) corners are skipped:
  // no shortest path bends round them. With `inner`, the reverse: the
  // inward corners of a floor, pushed into the room.
  function corners(poly, off, inner) {
    const pts = poly.map(scr);
    let area = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      area += p[0] * q[1] - q[0] * p[1];
    });
    const sign = (area > 0 ? 1 : -1) * (inner ? -1 : 1);
    const normal = (p, q) => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [((q[1] - p[1]) / len) * sign, (-(q[0] - p[0]) / len) * sign];
    };
    const out = [];
    pts.forEach((p, i) => {
      const prev = pts[(i + pts.length - 1) % pts.length];
      const next = pts[(i + 1) % pts.length];
      if (side(prev, p, next) * sign < 0) {
        return;
      }
      const n1 = normal(prev, p);
      const n2 = normal(p, next);
      const bx = n1[0] + n2[0];
      const by = n1[1] + n2[1];
      const len = Math.hypot(bx, by) || 1;
      // Far enough along the bisector to clear both walls, within reason.
      const k = off / Math.max(0.5, (bx * n1[0] + by * n1[1]) / len);
      out.push([p[0] + (bx / len) * k, (p[1] + (by / len) * k) / aspect]);
    });
    return out;
  }

  // Shortest path over the visibility graph of the waypoints.
  function search(scene, a, b, clearance) {
    const off = Math.max(1.2, clearance + 0.4);
    const spots = (scene.nav || []).slice();
    scene.blocks.forEach((poly) => {
      spots.push(...corners(poly, off));
    });
    if (scene.floor) {
      spots.push(...corners(scene.floor, off, true));
    }
    const nodes = [a, b].concat(spots.filter((p) => {
      if (scene.floor && !inside(scene.floor, p[0], p[1])) {
        return false;
      }
      return gaps(scene, p).every((g) => {
        return g > 0 && g >= clearance - tiny;
      });
    }));
    const near = nodes.map((p) => {
      return gaps(scene, p);
    });
    const best = nodes.map(() => {
      return Infinity;
    });
    const from = nodes.map(() => {
      return -1;
    });
    const done = nodes.map(() => {
      return false;
    });
    best[0] = 0;
    for (;;) {
      let u = -1;
      best.forEach((d, i) => {
        if (!done[i] && d < Infinity && (u < 0 || d < best[u])) {
          u = i;
        }
      });
      if (u < 0 || u === 1) {
        break;
      }
      done[u] = true;
      nodes.forEach((q, v) => {
        if (done[v] || !open(scene, nodes[u], q, clearance, near[u], near[v])) {
          return;
        }
        const d = best[u] + dist(nodes[u][0], nodes[u][1], q[0], q[1]);
        if (d < best[v]) {
          best[v] = d;
          from[v] = u;
        }
      });
    }
    if (from[1] < 0) {
      return null;
    }
    const path = [];
    for (let i = 1; i > 0; i = from[i]) {
      path.unshift(nodes[i]);
    }
    return path;
  }

  // Waypoints from (ax, ay) to (bx, by) that keep `scene.clearance` away
  // from every block. scene: { floor, blocks, clearance?, nav? }, where
  // `nav` lists extra aisle points the path may use. If no such path
  // exists it tries again hugging the furniture, then gives up and goes
  // straight.
  function route(scene, ax, ay, bx, by) {
    const a = [ax, ay];
    const b = [bx, by];
    const clearance = scene.clearance || 0;
    if (open(scene, a, b, clearance)) {
      return [b];
    }
    const path = search(scene, a, b, clearance) ||
      (clearance ? search(scene, a, b, 0) : null);
    return path || [b];
  }

  AA.nav = { aspect, corners, dist, gap, inside, open, route };
})();
