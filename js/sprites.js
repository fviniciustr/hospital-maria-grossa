/* ==========================================================================
   Gerador de Sprites & Tiles em Pixel Art Isométrico
   Inspirado nas 6 imagens de referência: estilo voxel/pixel com contornos
   escuros nítidos, mobiliário clínico, ala degradada com vinhas e HUD RPG.
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  const TILE_W = 48;
  const TILE_H = 24;
  const HALF_W = 24;
  const HALF_H = 12;

  const OUT = '#141821'; // Contorno escuro pixel art (Image 2 & 4)

  const cache = new Map();

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  function px(ctx, x, y, color, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function hash2d(x, y, seed = 1) {
    let n = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
    n = (n ^ (n >>> 16)) >>> 0;
    return (n % 1000) / 1000;
  }

  // Desenha um losango isométrico 48x24 pixel por pixel (sem antialiasing)
  function fillIsoDiamond(ctx, ox, oy, fn) {
    for (let dy = 0; dy < TILE_H; dy++) {
      // largura em cada linha para manter inclinação exata 2:1
      const dist = dy < HALF_H ? dy : TILE_H - 1 - dy;
      const halfSpan = dist * 2 + 2;
      const startX = HALF_W - halfSpan;
      const endX = HALF_W + halfSpan;
      for (let dx = startX; dx < endX; dx++) {
        const col = fn(dx, dy, dx === startX || dx === endX - 1 || dy === 0 || dy === TILE_H - 1);
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(ox + dx, oy + dy, 1, 1);
        }
      }
    }
  }

  // Desenha borda lateral (saia 3D do bloco isométrico, estilo Image 4)
  function drawIsoSkirt(ctx, ox, oy, thickness, leftColor, rightColor, edgeColor) {
    for (let x = 0; x < HALF_W; x++) {
      const yTop = HALF_H + Math.floor(x / 2);
      px(ctx, ox + x, oy + yTop, leftColor, 1, thickness);
      px(ctx, ox + x, oy + yTop + thickness, edgeColor, 1, 1);
    }
    for (let x = HALF_W; x < TILE_W; x++) {
      const yTop = TILE_H - 1 - Math.floor((x - HALF_W) / 2);
      px(ctx, ox + x, oy + yTop, rightColor, 1, thickness);
      px(ctx, ox + x, oy + yTop + thickness, edgeColor, 1, 1);
    }
  }

  function getFloorTile(type, ix = 0, iy = 0) {
    const variant = (ix + iy) & 1;
    const seed = ((ix * 7 + iy * 13) & 3);
    const key = `floor_${type}_${variant}_${seed}`;
    if (cache.has(key)) return cache.get(key);

    const { c, ctx } = makeCanvas(TILE_W, TILE_H + 5);
    fillIsoDiamond(ctx, 0, 0, (dx, dy, isEdge) => {
      // Coordenadas aproximadas na grade interna do ladrilho (2x2 sub-ladrilhos)
      const u = (dx - HALF_W) / HALF_W + (dy - HALF_H) / HALF_H;
      const v = (dy - HALF_H) / HALF_H - (dx - HALF_W) / HALF_W;
      const subGrout = Math.abs(u) < 0.09 || Math.abs(v) < 0.09;

      if (type === 'clean') {
        if (isEdge) return '#b6bec6';
        if (subGrout) return '#cfd6dd';
        return variant ? '#eceff2' : '#e2e7ec';
      }
      if (type === 'check') {
        if (isEdge) return '#8da4b3';
        const sub = ((u > 0 ? 1 : 0) ^ (v > 0 ? 1 : 0));
        return sub ? '#d8eceb' : '#f2f5f7';
      }
      if (type === 'ward') {
        if (isEdge) return '#92a5b5';
        if (subGrout) return '#b2c3d1';
        return variant ? '#d5e2eb' : '#cbd9e3';
      }
      if (type === 'bath') {
        if (isEdge) return '#6f8599';
        if (subGrout) return '#89a0b5';
        return variant ? '#a9bfd1' : '#9eb5c9';
      }
      if (type === 'threshold') {
        if (isEdge) return '#59423a';
        const border = Math.abs(u) > 0.72 || Math.abs(v) > 0.72;
        return border ? '#d4a347' : '#8c3b46';
      }
      if (type === 'hazard') {
        if (isEdge) return '#3a3f47';
        const stripe = Math.floor((dx + dy) / 5) % 2 === 0;
        return stripe ? '#d8a638' : '#353a42';
      }
      if (type === 'sterile') {
        if (isEdge) return '#71a8a3';
        if (subGrout) return '#98ccc6';
        return variant ? '#ccebe7' : '#bfe3de';
      }
      if (type === 'urgency') {
        if (isEdge) return '#a8968b';
        if (subGrout) return '#cbbcb2';
        return variant ? '#f0e7e0' : '#e6dcd3';
      }
      if (type === 'lab') {
        if (isEdge) return '#889bb0';
        if (subGrout) return '#adc0d4';
        return variant ? '#e4eef7' : '#d8e5f2';
      }
      if (type === 'triage') {
        if (isEdge) return '#7c9c96';
        if (subGrout) return '#a6c9c2';
        return variant ? '#dfefec' : '#d2e7e3';
      }
      if (type === 'pediatric') {
        if (isEdge) return '#95a5bd';
        const sub = ((u > 0 ? 1 : 0) ^ (v > 0 ? 1 : 0));
        return sub ? '#e4f0fa' : '#f7f2dc';
      }
      if (type === 'isolation') {
        if (isEdge) return '#949c7b';
        if (subGrout) return '#bcc4a3';
        return variant ? '#e8edd8' : '#dde3ca';
      }
      if (type === 'dining') {
        if (isEdge) return '#9e8468';
        const sub = ((u > 0 ? 1 : 0) ^ (v > 0 ? 1 : 0));
        return sub ? '#f0dec5' : '#e3ceb0';
      }
      if (type === 'kitchen') {
        if (isEdge) return '#7b8794';
        if (subGrout) return '#9aa6b2';
        return variant ? '#d9e1e8' : '#cdd6de';
      }
      if (type === 'sidewalk') {
        if (isEdge) return '#8d969e';
        if (subGrout) return '#aab2ba';
        return variant ? '#ced4da' : '#c3cad1';
      }
      if (type === 'plaza_stone') {
        if (isEdge) return '#7d7870';
        const sub = ((u > 0 ? 1 : 0) ^ (v > 0 ? 1 : 0));
        return sub ? '#dfd8cc' : '#cbc3b6';
      }
      if (type === 'asphalt' || type === 'parking_line') {
        if (isEdge) return '#272c33';
        if (type === 'parking_line' && Math.abs(v) < 0.14) return '#e6b83c';
        const r = hash2d(dx + seed * 7, dy + seed * 13, 5);
        return r < 0.15 ? '#353c45' : '#3e4652';
      }
      if (type === 'grass' || type === 'grass_flower') {
        if (isEdge) return '#3a7a34';
        const r = hash2d(dx + seed * 17, dy + seed * 23, 7);
        if (type === 'grass_flower' && r > 0.91 && dx > 10 && dx < 38 && dy > 5 && dy < 19) {
          return r > 0.955 ? '#fde047' : '#f472b6';
        }
        if (r < 0.18) return '#4d963e';
        return variant ? '#63b34b' : '#58a342';
      }
      if (type === 'old' || type === 'old_moss') {
        if (isEdge) return '#5b564e';
        const r = hash2d(dx + seed * 11, dy + seed * 19, 3);
        // Rachaduras estilo Imagem 1
        const crack =
          (seed === 0 && Math.abs(dx - 20 - Math.floor(dy * 0.4)) < 1 && dy > 4 && dy < 18) ||
          (seed === 1 && Math.abs(dy - 11 - Math.floor((dx - 24) * 0.2)) < 1 && dx > 12 && dx < 36) ||
          (seed === 2 && Math.abs(dx + dy - 33) < 1 && dy > 6 && dy < 19) ||
          (seed === 3 && Math.abs(dx - 28 + Math.floor(dy * 0.3)) < 1 && dy > 5 && dy < 17);
        if (crack) return '#423e38';
        if (type === 'old_moss' && r > 0.72 && (dx > 8 && dx < 40 && dy > 4 && dy < 20)) {
          return r > 0.87 ? '#5fa346' : '#3e7833';
        }
        if (subGrout) return '#706a60';
        if (r < 0.14) return '#80796d';
        return variant ? '#9c9485' : '#8f8779';
      }
      return '#cbd5e1';
    });

    // Pequeno relevo na base (diorama 3D)
    const isOld = type === 'old' || type === 'old_moss';
    const isGrass = type === 'grass' || type === 'grass_flower';
    const isAsphalt = type === 'asphalt' || type === 'parking_line';
    drawIsoSkirt(
      ctx,
      0,
      0,
      4,
      isOld ? '#4c473f' : isGrass ? '#427035' : isAsphalt ? '#232830' : '#8395a8',
      isOld ? '#38342e' : isGrass ? '#2f5425' : isAsphalt ? '#181c21' : '#65778a',
      OUT
    );

    cache.set(key, { canvas: c, ax: HALF_W, ay: HALF_H });
    return cache.get(key);
  }

  // Paredes Isométricas: side = 'nw' (topo->esquerda, face voltada SE) ou 'ne' (topo->direita, face voltada SW)
  function getWallSprite(side, style, isCutaway = false) {
    const key = `wall_${side}_${style}_${isCutaway ? 'cut' : 'full'}`;
    if (cache.has(key)) return cache.get(key);

    const W = 28;
    const WALL_H = isCutaway ? 14 : 38;
    const H = WALL_H + 18;
    const { c, ctx } = makeCanvas(W, H);

    const isOld = style.startsWith('old');
    const faceBase = isOld
      ? side === 'nw' ? '#9e9686' : '#857d6e'
      : side === 'nw' ? '#e7e4dc' : '#d2cfc5';
    const faceShade = isOld
      ? side === 'nw' ? '#7b7466' : '#635d51'
      : side === 'nw' ? '#c5c1b8' : '#b2aea4';
    const topColor = isOld ? '#6e685c' : '#f4f2ec';
    const trimColor = isOld ? '#4b453d' : '#586e7d';

    // Desenha coluna por coluna seguindo a inclinação 2:1 da aresta
    for (let i = 0; i < HALF_W; i++) {
      const wx = side === 'nw' ? HALF_W - 1 - i + 2 : 2 + i;
      const wyBottom = H - 15 + Math.floor(i / 2);
      const wyTop = wyBottom - WALL_H;

      // Contorno externo
      px(ctx, wx, wyTop - 3, OUT, 1, 1);
      // Topo da parede (3px)
      px(ctx, wx, wyTop - 2, topColor, 1, 2);
      px(ctx, wx, wyTop, OUT, 1, 1);

      // Face principal
      for (let y = wyTop + 1; y < wyBottom; y++) {
        const fromBottom = wyBottom - y;
        let col = faceBase;
        if (fromBottom <= 4) col = trimColor;
        else if (fromBottom === 5) col = faceShade;
        else if (isOld && hash2d(wx, y, 9) > 0.88) col = faceShade;
        px(ctx, wx, y, col, 1, 1);
      }
      // Borda inferior
      px(ctx, wx, wyBottom, OUT, 1, 1);
    }

    // Bordas verticais das extremidades
    const leftX = 2;
    const rightX = HALF_W + 1;
    const leftBot = side === 'nw' ? H - 4 : H - 15;
    const rightBot = side === 'nw' ? H - 15 : H - 4;
    px(ctx, leftX, leftBot - WALL_H - 2, OUT, 1, WALL_H + 3);
    px(ctx, rightX, rightBot - WALL_H - 2, OUT, 1, WALL_H + 3);

    // Detalhes arquitetônicos apenas quando parede inteira (não cutaway)
    if (!isCutaway) {
      if (style === 'clean_window' || style === 'old_window') {
        for (let i = 6; i < 18; i++) {
          const wx = side === 'nw' ? HALF_W - 1 - i + 2 : 2 + i;
          const wyBot = H - 15 + Math.floor(i / 2);
          for (let wy = wyBot - 29; wy <= wyBot - 13; wy++) {
            const border = i === 6 || i === 17 || wy === wyBot - 29 || wy === wyBot - 13;
            if (border) {
              px(ctx, wx, wy, style === 'old_window' ? '#3d362d' : '#586c7a');
            } else if (style === 'old_window') {
              // Vidro estilhaçado e escuridão com luz externa
              const shard = (i + wy) % 5 === 0 || (i === 11 && wy < wyBot - 20);
              px(ctx, wx, wy, shard ? '#9cb2bd' : '#1b2229');
            } else {
              const shine = i - (wy - (wyBot - 29)) === 4;
              px(ctx, wx, wy, shine ? '#dff5ff' : '#8fd0eb');
            }
          }
        }
      }

      if (style === 'old_window' || style === 'old_vines') {
        // Vinhas e musgo estilo Imagens 5 e 6
        const vineCoords = [
          [7, 10], [8, 12], [8, 15], [9, 18], [9, 22], [10, 26], [10, 30],
          [15, 8], [16, 11], [16, 14], [15, 17], [17, 19], [17, 23],
          [12, 28], [13, 30], [11, 32],
        ];
        for (const [ci, hOff] of vineCoords) {
          const wx = side === 'nw' ? HALF_W - 1 - ci + 2 : 2 + ci;
          const wy = H - 15 + Math.floor(ci / 2) - WALL_H + hOff;
          px(ctx, wx, wy, '#2d5c28', 2, 2);
          px(ctx, wx, wy, '#58a846', 1, 1);
        }
      }

      if (style === 'clean_xray') {
        // Negatoscópio com exame de Raio-X (Image 3)
        for (let i = 7; i < 17; i++) {
          const wx = side === 'nw' ? HALF_W - 1 - i + 2 : 2 + i;
          const wyBot = H - 15 + Math.floor(i / 2);
          for (let wy = wyBot - 27; wy <= wyBot - 15; wy++) {
            const border = i === 7 || i === 16 || wy === wyBot - 27 || wy === wyBot - 15;
            if (border) px(ctx, wx, wy, '#222b36');
            else {
              // Silhueta brilhante de tórax/crânio em azul
              const bone = (i >= 10 && i <= 13 && wy >= wyBot - 24 && wy <= wyBot - 18 && (wy % 2 === 0 || i === 11));
              px(ctx, wx, wy, bone ? '#e2f4ff' : '#3388b8');
            }
          }
        }
      }

      if (style === 'clean_cross' || style === 'old_cross') {
        // Cruz Vermelha na parede (Image 6)
        const midI = 12;
        const wx = side === 'nw' ? HALF_W - 1 - midI + 2 : 2 + midI;
        const wy = H - 15 + Math.floor(midI / 2) - 22;
        const col = style === 'old_cross' ? '#8c3333' : '#d93b49';
        px(ctx, wx - 1, wy - 3, col, 3, 7);
        px(ctx, wx - 3, wy - 1, col, 7, 3);
      }

      if (style === 'clean_exit' || style === 'old_quiet') {
        for (let i = 8; i < 16; i++) {
          const wx = side === 'nw' ? HALF_W - 1 - i + 2 : 2 + i;
          const wy = H - 15 + Math.floor(i / 2) - 27;
          px(ctx, wx, wy, style === 'clean_exit' ? '#2c7a4b' : '#3b5170', 1, 5);
          if (i > 9 && i < 14 && (i % 2 === 0)) {
            px(ctx, wx, wy + 2, '#f5f7fa', 1, 1);
          }
        }
      }

      if (style === 'old' || style === 'old_vines' || style === 'old_cross') {
        // Rachaduras e tijolo exposto
        const ci = 10;
        const wx = side === 'nw' ? HALF_W - 1 - ci + 2 : 2 + ci;
        const wy = H - 15 + Math.floor(ci / 2) - 16;
        px(ctx, wx, wy, '#7a473a', 3, 2);
        px(ctx, wx + 2, wy + 2, '#4a4339', 1, 4);
      }
    }

    // Âncora na base da aresta (canto Norte/topo do tile)
    const ax = side === 'nw' ? HALF_W + 1 : 2;
    const ay = H - 15;
    cache.set(key, { canvas: c, ax, ay });
    return cache.get(key);
  }

  // Portas Isométricas (aberta, fechada, trancada com leitor de cartão)
  function getDoorSprite(side, state, isCutaway = false) {
    const key = `door_${side}_${state}_${isCutaway ? 'cut' : 'full'}`;
    if (cache.has(key)) return cache.get(key);

    const W = 28;
    const WALL_H = isCutaway ? 14 : 38;
    const H = WALL_H + 18;
    const { c, ctx } = makeCanvas(W, H);

    const isLocked = state === 'locked';
    const isOpen = state === 'open';
    const frameCol = isLocked ? '#3e4756' : '#6c523b';

    for (let i = 0; i < HALF_W; i++) {
      const wx = side === 'nw' ? HALF_W - 1 - i + 2 : 2 + i;
      const wyBot = H - 15 + Math.floor(i / 2);
      const wyTop = wyBot - WALL_H;

      const inDoor = i >= 5 && i <= 18;
      // Topo da parede acima da porta (quando aberta em cutaway, deixa passagem visível)
      if (!isCutaway || !isOpen || !inDoor) {
        px(ctx, wx, wyTop - 3, OUT);
        px(ctx, wx, wyTop - 2, '#f0ede6', 1, 2);
        px(ctx, wx, wyTop, OUT);
      }

      for (let y = wyTop + 1; y < wyBot; y++) {
        const fromBot = wyBot - y;
        if (!inDoor || (!isCutaway && fromBot > 28)) {
          // Parede ao redor da moldura
          px(ctx, wx, y, side === 'nw' ? '#e2dfd7' : '#ccc8be');
        } else if (i === 5 || i === 18 || (!isCutaway && fromBot === 28)) {
          px(ctx, wx, y, frameCol);
        } else if (!isOpen) {
          // Folha da porta fechada
          if (isLocked) {
            // Porta de segurança com visor e barra
            const isWindow = !isCutaway && i >= 9 && i <= 14 && fromBot >= 15 && fromBot <= 23;
            const isBar = isWindow && (i === 11 || i === 12);
            if (isBar) px(ctx, wx, y, '#2b323d');
            else if (isWindow) px(ctx, wx, y, '#202b36');
            else px(ctx, wx, y, i % 2 === 0 ? '#5c6675' : '#525b69');
          } else {
            const isGlass = !isCutaway && i >= 9 && i <= 14 && fromBot >= 16 && fromBot <= 23;
            px(ctx, wx, y, isGlass ? '#93d5eb' : '#96704e');
          }
        }
      }
      if (!inDoor || !isOpen) {
        px(ctx, wx, wyBot, OUT);
      }
    }

    // Luz do leitor de cartão na porta trancada ou maçaneta
    if (!isOpen) {
      const lx = side === 'nw' ? HALF_W - 3 : 7;
      const ly = isCutaway ? H - 17 : H - 24;
      px(ctx, lx, ly, isLocked ? '#ff3b4e' : '#f4c55b', 2, 2);
    }

    const ax = side === 'nw' ? HALF_W + 1 : 2;
    const ay = H - 15;
    cache.set(key, { canvas: c, ax, ay });
    return cache.get(key);
  }

  // Caixa isométrica genérica para móveis voxel/pixel (largura x profundidade x altura em pixels)
  function drawIsoBox(ctx, cx, by, rx, ry, h, topCol, leftCol, rightCol, outline = true) {
    // Centro da base em (cx, by)
    // Desenha camada por camada de baixo até h
    for (let z = 0; z <= h; z++) {
      const yBase = by - z;
      const isTop = z === h;
      const isBot = z === 0;
      for (let dy = -ry; dy <= ry; dy++) {
        for (let dx = -rx; dx <= rx; dx++) {
          // Equação do losango: |dx|/rx + |dy|/ry <= 1
          const norm = Math.abs(dx) / rx + Math.abs(dy) / ry;
          if (norm > 1.02) continue;
          const isEdge = norm > 0.85;

          if (isTop) {
            px(ctx, cx + dx, yBase + dy, isEdge && outline ? OUT : topCol);
          } else if (dy >= 0) {
            // Faces frontais (esquerda: dx <= 0, direita: dx > 0)
            const isLeftEdge = Math.abs(dx) === rx || (isBot && isEdge);
            if (outline && (isLeftEdge || Math.abs(dx + rx) < 1 || Math.abs(dx - rx) < 1)) {
              px(ctx, cx + dx, yBase + dy, OUT);
            } else if (isEdge) {
              px(ctx, cx + dx, yBase + dy, dx <= 0 ? leftCol : rightCol);
            }
          }
        }
      }
    }
    if (outline) {
      // Contorno vertical esquerdo e direito
      px(ctx, cx - rx, by - h, OUT, 1, h + 1);
      px(ctx, cx + rx, by - h, OUT, 1, h + 1);
    }
  }

  // Prisma isométrico orientado aos eixos 2:1 (u = meio-comprimento +gx, v = meio-comprimento +gy)
  function drawIsoPrism(ctx, cx, by, u, v, h, topCol, leftCol, rightCol, outline = true) {
    // Faces frontais: b = +v (face esquerda W->S) e a = +u (face direita E->S)
    for (let z = 0; z < h; z++) {
      const yOff = by - z;
      for (let a = -u; a <= u; a += 0.5) {
        const sx = cx + 2 * a - 2 * v;
        const sy = yOff + a + v;
        const isBorder = outline && (z === 0 || Math.abs(a) >= u - 0.5);
        px(ctx, sx, sy, isBorder ? OUT : leftCol);
      }
      for (let b = -v; b <= v; b += 0.5) {
        const sx = cx + 2 * u - 2 * b;
        const sy = yOff + u + b;
        const isBorder = outline && (z === 0 || Math.abs(b) >= v - 0.5);
        px(ctx, sx, sy, isBorder ? OUT : rightCol);
      }
    }
    // Face superior em y = by - h
    for (let a = -u; a <= u; a += 0.5) {
      for (let b = -v; b <= v; b += 0.5) {
        const sx = cx + 2 * a - 2 * b;
        const sy = by - h + a + b;
        const edge = outline && (Math.abs(a) >= u - 0.5 || Math.abs(b) >= v - 0.5);
        px(ctx, sx, sy, edge ? OUT : topCol);
      }
    }
  }

  // Mobiliário Hospitalar detalhado em Pixel Art
  function getPropSprite(kind, frame = 0) {
    const key = `prop_${kind}_${frame}`;
    if (cache.has(key)) return cache.get(key);

    // Camas Hospitalares Verticais 1x2 (orientadas ao longo de +gy)
    if (kind.startsWith('bed_v_')) {
      const W = 60;
      const H = 56;
      const { c, ctx } = makeCanvas(W, H);
      const isWhite = kind === 'bed_v_white';
      const isOccupied = kind === 'bed_v_occupied';
      const isPed = kind === 'bed_v_pediatric';
      const isIso = kind === 'bed_v_isolation';

      const blanket = isWhite ? '#d9e3ec' : isPed ? '#6ec6f5' : isIso ? '#c29b59' : '#4a98d9';
      const blanketL = isWhite ? '#b9c9d9' : isPed ? '#4ba3d4' : isIso ? '#9c783e' : '#3574ab';
      const blanketR = isWhite ? '#9eb2c4' : isPed ? '#3885b3' : isIso ? '#7a5c2c' : '#285987';

      drawIsoPrism(ctx, 30, 39, 5, 9, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      // Estrutura e colchão
      drawIsoPrism(ctx, 30, 37, 4.5, 9, 3, '#788896', '#5e6d7a', '#495561');
      drawIsoPrism(ctx, 30, 34, 4, 8.5, 3, '#eef3f7', '#cfd8e0', '#b3c0cc');
      // Cobertor na metade dos pés (deslocado +gy: cx - 7, by + 3.5)
      drawIsoPrism(ctx, 24, 34, 4, 5.5, 4, blanket, blanketL, blanketR);
      // Travesseiro na cabeceira (-gy: cx + 10, by - 5)
      drawIsoPrism(ctx, 40, 26, 2.8, 2, 2, isPed ? '#fef08a' : '#ffffff', '#cfd7df', '#bcc7d1');

      if (isOccupied) {
        drawIsoBox(ctx, 39, 25, 3, 2, 3, '#e3ad86', '#c48d67', '#b07b57');
        px(ctx, 38, 21, '#4a3525', 4, 2);
      }

      // Cabeceira metálica atrás (-gy)
      for (let i = -3; i <= 3; i += 3) {
        const bx = 48 + i * 2;
        const by = 22 + i;
        px(ctx, bx, by - 9, OUT, 2, 10);
        px(ctx, bx, by - 8, '#a7b7c4', 1, 8);
      }
      for (let a = -3; a <= 3; a += 0.5) {
        px(ctx, 48 + a * 2, 13 + a, '#a7b7c4', 1, 2);
      }

      cache.set(key, { canvas: c, ax: 30, ay: 37 });
      return cache.get(key);
    }

    // Camas Hospitalares (clean_blue, clean_white, occupied, old_rust)
    if (kind.startsWith('bed_')) {
      const W = 54;
      const H = 44;
      const { c, ctx } = makeCanvas(W, H);
      const isOld = kind === 'bed_old_rust';
      const isWhite = kind === 'bed_clean_white';
      const isOccupied = kind === 'bed_occupied';

      const frameCol = isOld ? '#6e523d' : '#788896';
      const frameHi = isOld ? '#8f6b50' : '#a7b7c4';
      const sheetCol = isOld ? '#999280' : '#eef3f7';
      const blanketCol = isOld ? '#6f6c5a' : isWhite ? '#d9e3ec' : '#4a98d9';
      const blanketShade = isOld ? '#545142' : isWhite ? '#b9c9d9' : '#3574ab';

      // Sombra no chão
      drawIsoBox(ctx, 27, 36, 19, 10, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      // Rodinhas
      for (const [wx, wy] of [[14, 33], [27, 40], [40, 33]]) {
        px(ctx, wx, wy, OUT, 2, 3);
      }
      // Estrutura inferior & colchão
      drawIsoBox(ctx, 27, 34, 17, 9, 4, frameCol, frameCol, '#53606b');
      drawIsoBox(ctx, 27, 30, 16, 8, 4, sheetCol, '#cfd8e0', '#b3c0cc');

      // Cobertor sobre a metade inferior (pés da cama para SW/SE)
      drawIsoBox(ctx, 31, 32, 11, 6, 4, blanketCol, blanketShade, blanketShade);

      // Travesseiro no topo
      drawIsoBox(ctx, 20, 24, 6, 3, 2, isOld ? '#878070' : '#ffffff', '#cfd7df', '#bcc7d1');

      // Paciente deitado (Image 2 & 3)
      if (isOccupied) {
        drawIsoBox(ctx, 22, 23, 4, 2, 3, '#e3ad86', '#c48d67', '#b07b57'); // Cabeça
        px(ctx, 20, 18, '#4a3525', 5, 2); // Cabelo
        px(ctx, 22, 21, '#222', 1, 1);
        px(ctx, 24, 21, '#222', 1, 1);
        // Volume sob o cobertor
        drawIsoBox(ctx, 29, 28, 7, 4, 3, '#5da8e6', blanketCol, blanketShade);
      }

      // Cabeceira de metal/ferro atrás
      for (let i = 0; i < 4; i++) {
        const bx = 13 + i * 4;
        const by = 22 - i * 2;
        px(ctx, bx, by - 9, OUT, 2, 11);
        px(ctx, bx, by - 8, frameHi, 1, 9);
      }
      px(ctx, 13, 13, frameHi, 13, 2);

      // Grades laterais/pés
      px(ctx, 36, 26, frameHi, 2, 7);
      px(ctx, 41, 28, frameHi, 2, 7);

      if (isOld) {
        // Manchas de ferrugem e lençol rasgado
        px(ctx, 28, 25, '#6b3e2e', 4, 2);
        px(ctx, 33, 28, '#4f483d', 3, 2);
      }

      cache.set(key, { canvas: c, ax: 27, ay: 34 });
      return cache.get(key);
    }

    // Cortina Hospitalar Turquesa (Images 3 & 6)
    if (kind === 'curtain_nw' || kind === 'curtain_ne') {
      const W = 32;
      const H = 48;
      const { c, ctx } = makeCanvas(W, H);
      const isNW = kind === 'curtain_nw';
      for (let i = 2; i < 22; i++) {
        const wx = isNW ? 26 - i : 4 + i;
        const wyBot = 35 + Math.floor(i / 2);
        const pleat = i % 3 === 0 ? '#3e9c99' : i % 3 === 1 ? '#57b8b3' : '#73ccc6';
        px(ctx, wx, wyBot - 29, '#9eb0bd', 1, 2); // Trilho cromado
        px(ctx, wx, wyBot - 27, OUT, 1, 1);
        px(ctx, wx, wyBot - 26, pleat, 1, 25);
        px(ctx, wx, wyBot - 1, '#2b6e6c', 1, 1);
      }
      cache.set(key, { canvas: c, ax: isNW ? 16 : 15, ay: 40 });
      return cache.get(key);
    }

    // Suporte de Soro / Bolsa de Sangue (Images 1, 3, 5, 6)
    if (kind.startsWith('iv_')) {
      const W = 24;
      const H = 44;
      const { c, ctx } = makeCanvas(W, H);
      const isRed = kind === 'iv_red';
      const isOld = kind === 'iv_old';
      const pole = isOld ? '#6e6559' : '#b8c4cf';
      // Base tripé
      px(ctx, 8, 37, OUT, 8, 2);
      px(ctx, 11, 35, OUT, 2, 5);
      px(ctx, 9, 37, pole, 6, 1);
      // Haste vertical
      px(ctx, 11, 8, OUT, 2, 28);
      px(ctx, 11, 9, pole, 1, 26);
      // Gancho superior
      px(ctx, 8, 7, OUT, 8, 2);
      px(ctx, 9, 7, pole, 6, 1);
      if (!isOld) {
        const bagCol = isRed ? '#d93848' : '#53b7e8';
        const bagHi = isRed ? '#ff7885' : '#a6e3ff';
        px(ctx, 7, 10, OUT, 5, 8);
        px(ctx, 8, 11, bagCol, 3, 6);
        px(ctx, 8, 11, bagHi, 1, 4);
        // Gota animada
        if (frame % 2 === 1) px(ctx, 9, 19, bagHi, 1, 2);
      } else {
        // Soro caído/quebrado
        px(ctx, 14, 10, '#5a6354', 3, 5);
      }
      cache.set(key, { canvas: c, ax: 12, ay: 38 });
      return cache.get(key);
    }

    // Tomógrafo / Ressonância (Image 3)
    if (kind === 'mri_scanner') {
      const W = 68;
      const H = 64;
      const { c, ctx } = makeCanvas(W, H);
      // Sombra
      drawIsoBox(ctx, 34, 52, 25, 13, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      // Bloco principal do arco (Gantry)
      drawIsoBox(ctx, 29, 44, 16, 10, 26, '#e8eef2', '#b9c6d1', '#95a5b5');
      // Abertura circular escura
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          if (dx * dx + dy * dy <= 34) {
            px(ctx, 33 + dx, 27 + dy, dx * dx + dy * dy > 24 ? '#4d5c6b' : '#1b242e');
          }
        }
      }
      // Mesa deslizante azul do paciente
      drawIsoBox(ctx, 41, 48, 13, 7, 10, '#4ca2db', '#3474a1', '#285c82');
      drawIsoBox(ctx, 44, 38, 10, 5, 2, '#eef5fa', '#cbd8e3', '#b3c2d1');
      // LEDs indicadores pulsantes
      px(ctx, 20, 22, frame % 2 === 0 ? '#4ae37c' : '#267843', 2, 2);
      px(ctx, 20, 26, '#f4c55b', 2, 2);

      cache.set(key, { canvas: c, ax: 34, ay: 48 });
      return cache.get(key);
    }

    // Monitor de Sinais Vitais + Carrinho (Image 3 & 6)
    if (kind === 'monitor_cart' || kind === 'monitor_old') {
      const W = 32;
      const H = 44;
      const { c, ctx } = makeCanvas(W, H);
      const isOld = kind === 'monitor_old';
      drawIsoBox(ctx, 16, 36, 9, 5, 13, isOld ? '#827b6d' : '#dfe7ee', isOld ? '#635d52' : '#aebcc9', isOld ? '#4e4940' : '#8e9fad');
      // Gavetas na frente
      px(ctx, 17, 29, OUT, 6, 3);
      px(ctx, 17, 33, OUT, 6, 3);
      // Tela do monitor em cima
      drawIsoBox(ctx, 16, 23, 7, 4, 9, '#b5c1cc', '#778594', '#586470');
      px(ctx, 11, 15, '#13241d', 9, 7);
      if (!isOld) {
        // Onda ECG verde animada
        const wave = frame % 2 === 0 ? [3, 3, 1, 5, 3, 3, 2, 3] : [3, 2, 3, 3, 1, 5, 3, 3];
        for (let i = 0; i < 8; i++) {
          px(ctx, 12 + i, 15 + wave[i], '#4ef28b');
        }
      } else {
        px(ctx, 13, 17, '#634333', 5, 3); // ferrugem/tela quebrada
      }
      cache.set(key, { canvas: c, ax: 16, ay: 36 });
      return cache.get(key);
    }

    // Mesa / Balcão de Recepção ou Escritório (Images 1, 3, 5)
    if (kind === 'desk_monitor' || kind === 'desk_papers' || kind === 'desk_old') {
      const W = 46;
      const H = 40;
      const { c, ctx } = makeCanvas(W, H);
      const isOld = kind === 'desk_old';
      const topC = isOld ? '#7d6952' : '#a8835c';
      const leftC = isOld ? '#5e4e3c' : '#7d5f41';
      const rightC = isOld ? '#4a3d2f' : '#634a31';

      drawIsoBox(ctx, 23, 32, 16, 8, 12, topC, leftC, rightC);
      if (kind === 'desk_monitor') {
        // Monitor + teclado
        drawIsoBox(ctx, 20, 19, 5, 3, 7, '#cfd8e0', '#8f9eab', '#687685');
        px(ctx, 17, 13, '#38bdf8', 5, 4);
        drawIsoBox(ctx, 26, 22, 4, 2, 1, '#dce3ea', '#9fb0bf', '#7a8a99');
      } else {
        // Folhas de prontuário e telefone
        px(ctx, 16, 17, '#f1efe7', 6, 4);
        px(ctx, 23, 19, '#e3dfd2', 5, 3);
        if (kind === 'desk_papers') {
          drawIsoBox(ctx, 28, 18, 3, 2, 2, '#334155', '#1e293b', '#0f172a');
        }
      }
      cache.set(key, { canvas: c, ax: 23, ay: 32 });
      return cache.get(key);
    }

    // Armário Médico / Vestiário (Images 3 & 5)
    if (kind === 'cabinet_med' || kind === 'locker' || kind === 'vending') {
      const W = 38;
      const H = 52;
      const { c, ctx } = makeCanvas(W, H);
      if (kind === 'vending') {
        drawIsoBox(ctx, 19, 44, 12, 6, 26, '#48607a', '#2c3d52', '#1f2b3b');
        // Visor iluminado com bebidas
        for (let y = 21; y <= 34; y++) {
          for (let x = 20; x <= 28; x++) {
            const glow = (y % 4 === 0) ? '#9be7ff' : (x % 3 === 0 ? '#f4c55b' : '#409cff');
            px(ctx, x, y + Math.floor((28 - x) / 2), glow);
          }
        }
        px(ctx, 22, 37, '#0f172a', 5, 3); // Dispensador
      } else if (kind === 'locker') {
        drawIsoBox(ctx, 19, 44, 11, 6, 25, '#8a96a3', '#606b78', '#4a535e');
        // Frestas de ventilação do armário
        px(ctx, 21, 24, OUT, 4, 1);
        px(ctx, 21, 26, OUT, 4, 1);
        px(ctx, 26, 33, '#f4c55b', 1, 2); // Maçaneta
      } else {
        // Armário de madeira/aço com frascos visíveis (Image 3)
        drawIsoBox(ctx, 19, 44, 12, 6, 22, '#b08b63', '#806243', '#634a31');
        px(ctx, 21, 26, '#508eb3', 6, 8);
        px(ctx, 22, 28, '#f4c55b', 2, 3);
        px(ctx, 25, 29, '#e04f5f', 2, 3);
      }
      cache.set(key, { canvas: c, ax: 19, ay: 44 });
      return cache.get(key);
    }

    // Cadeira de Espera / Cadeira de Rodas (Images 1, 3, 5)
    if (kind === 'chair' || kind === 'wheelchair') {
      const W = 32;
      const H = 36;
      const { c, ctx } = makeCanvas(W, H);
      if (kind === 'wheelchair') {
        drawIsoBox(ctx, 16, 27, 7, 4, 5, '#3b5875', '#273b52', '#1c2b3d');
        // Encosto
        px(ctx, 10, 12, OUT, 8, 10);
        px(ctx, 11, 13, '#48698c', 6, 8);
        // Roda grande
        for (let dy = -5; dy <= 5; dy++) {
          for (let dx = -4; dx <= 4; dx++) {
            const d = dx * dx + dy * dy;
            if (d <= 22 && d >= 10) px(ctx, 18 + dx, 25 + dy, '#2b313b');
            else if (d < 4) px(ctx, 18 + dx, 25 + dy, '#cbd5e1');
          }
        }
      } else {
        drawIsoBox(ctx, 16, 28, 6, 3, 6, '#5b829e', '#405f75', '#2f4759');
        px(ctx, 11, 14, OUT, 7, 9);
        px(ctx, 12, 15, '#6c98b8', 5, 7);
      }
      cache.set(key, { canvas: c, ax: 16, ay: 28 });
      return cache.get(key);
    }

    // Cilindros de Oxigênio (Image 1)
    if (kind === 'oxygen') {
      const W = 26;
      const H = 36;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 10, 29, 4, 2, 14, '#5a8f69', '#3f6e4c', '#2c5236');
      px(ctx, 9, 13, '#d9b54a', 2, 2);
      drawIsoBox(ctx, 16, 31, 4, 2, 14, '#6b7a85', '#4c5861', '#384147');
      px(ctx, 15, 15, '#d9b54a', 2, 2);
      cache.set(key, { canvas: c, ax: 13, ay: 30 });
      return cache.get(key);
    }

    // Pia Cirúrgica & Vaso Sanitário (Image 3)
    if (kind === 'sink' || kind === 'toilet') {
      const W = 34;
      const H = 36;
      const { c, ctx } = makeCanvas(W, H);
      if (kind === 'sink') {
        drawIsoBox(ctx, 17, 29, 9, 5, 11, '#d7e2eb', '#9fb0bf', '#7d8fa1');
        drawIsoBox(ctx, 17, 19, 6, 3, 1, '#5882a6', '#5882a6', '#5882a6', false);
        px(ctx, 15, 11, '#9fb0bf', 2, 6); // Torneira
        px(ctx, 16, 11, '#cbd5e1', 3, 2);
      } else {
        drawIsoBox(ctx, 17, 29, 6, 4, 7, '#f1f5f9', '#cbd5e1', '#94a3b8');
        drawIsoBox(ctx, 13, 24, 4, 2, 11, '#ffffff', '#dce3eb', '#b7c3cf');
      }
      cache.set(key, { canvas: c, ax: 17, ay: 29 });
      return cache.get(key);
    }

    // Vaso de Planta / Lixeira / Carrinho / Escombros / Disjuntor / Lâmpada
    if (kind === 'plant') {
      const W = 28;
      const H = 36;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 14, 30, 5, 3, 6, '#9c5a3c', '#7a432b', '#5e321f');
      // Folhagem viva em pixel art
      for (const [lx, ly, col] of [
        [14, 15, '#2d7a36'], [10, 18, '#3ca347'], [18, 18, '#3ca347'],
        [14, 19, '#5ec958'], [12, 14, '#5ec958'], [16, 16, '#2d7a36']
      ]) {
        px(ctx, lx - 2, ly - 2, OUT, 5, 5);
        px(ctx, lx - 1, ly - 1, col, 3, 3);
      }
      cache.set(key, { canvas: c, ax: 14, ay: 30 });
      return cache.get(key);
    }

    if (kind === 'bin_bio' || kind === 'bin_recycle') {
      const W = 24;
      const H = 30;
      const { c, ctx } = makeCanvas(W, H);
      const isBio = kind === 'bin_bio';
      drawIsoBox(
        ctx, 12, 24, 5, 3, 10,
        isBio ? '#e04856' : '#43a858',
        isBio ? '#b32d3b' : '#2e7d40',
        isBio ? '#87202b' : '#215e2f'
      );
      cache.set(key, { canvas: c, ax: 12, ay: 24 });
      return cache.get(key);
    }

    if (kind === 'cart' || kind === 'cart_broken') {
      const W = 38;
      const H = 36;
      const { c, ctx } = makeCanvas(W, H);
      const isBroken = kind === 'cart_broken';
      const metal = isBroken ? '#787166' : '#b8c7d4';
      const shade = isBroken ? '#59534b' : '#7f92a3';
      drawIsoBox(ctx, 19, 28, 11, 5, 2, metal, shade, shade);
      drawIsoBox(ctx, 19, 20, 11, 5, 2, metal, shade, shade);
      px(ctx, 10, 19, OUT, 2, 11);
      px(ctx, 26, 19, OUT, 2, 11);
      px(ctx, 19, 23, OUT, 2, 10);
      if (!isBroken) {
        px(ctx, 16, 15, '#53b7e8', 3, 3);
        px(ctx, 20, 16, '#f4c55b', 3, 2);
      }
      cache.set(key, { canvas: c, ax: 19, ay: 29 });
      return cache.get(key);
    }

    // Aparelho de Raio-X / Radiografia (2x1)
    if (kind === 'xray_machine') {
      const W = 56;
      const H = 56;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 28, 44, 18, 9, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      // Mesa radiográfica
      drawIsoBox(ctx, 30, 42, 16, 8, 9, '#dce7f0', '#9fb3c4', '#7e93a6');
      drawIsoBox(ctx, 31, 33, 14, 7, 2, '#4ea3d9', '#387eab', '#296085');
      // Coluna e braço emissor de Raio-X
      drawIsoBox(ctx, 18, 36, 4, 2, 26, '#c2cfd9', '#8a99a8', '#687685');
      drawIsoBox(ctx, 27, 19, 8, 4, 5, '#edf4f7', '#a8b7c4', '#8697a6');
      px(ctx, 26, 20, '#38bdf8', 3, 2);
      cache.set(key, { canvas: c, ax: 28, ay: 42 });
      return cache.get(key);
    }

    // Biombo de proteção radiológica
    if (kind === 'lead_screen') {
      const W = 30;
      const H = 44;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 15, 36, 9, 4, 24, '#cbd5e1', '#7f8fa3', '#5f6f82');
      px(ctx, 16, 17, '#7dd3fc', 6, 6);
      cache.set(key, { canvas: c, ax: 15, ay: 36 });
      return cache.get(key);
    }

    // Mesa Cirúrgica (2x1) — Centro Cirúrgico
    if (kind === 'operating_table') {
      const W = 54;
      const H = 44;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 27, 35, 16, 8, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      // Pedestal central cromado
      drawIsoBox(ctx, 27, 34, 6, 3, 7, '#b5c2ce', '#7c8b99', '#5d6b78');
      // Tampo e campo cirúrgico estéril turquesa
      drawIsoBox(ctx, 27, 27, 16, 8, 3, '#cbd5e1', '#94a3b8', '#64748b');
      drawIsoBox(ctx, 28, 24, 14, 7, 2, '#3db8a9', '#2b8c80', '#1f6e64');
      drawIsoBox(ctx, 20, 21, 4, 2, 2, '#eef5fa', '#cbd5e1', '#94a3b8');
      cache.set(key, { canvas: c, ax: 27, ay: 34 });
      return cache.get(key);
    }

    // Foco Cirúrgico de Coluna/Aéreo
    if (kind === 'surgical_lamp') {
      const W = 32;
      const H = 52;
      const { c, ctx } = makeCanvas(W, H);
      px(ctx, 13, 43, OUT, 6, 3);
      px(ctx, 14, 44, '#94a3b8', 4, 1);
      px(ctx, 15, 14, OUT, 2, 30);
      px(ctx, 15, 15, '#cbd5e1', 1, 28);
      drawIsoBox(ctx, 18, 15, 7, 4, 3, '#e2e8f0', '#94a3b8', '#64748b');
      px(ctx, 15, 16, '#fef08a', 6, 2);
      cache.set(key, { canvas: c, ax: 16, ay: 44 });
      return cache.get(key);
    }

    // Mesa Auxiliar Cirúrgica (Instrumentais)
    if (kind === 'surgical_tray') {
      const W = 30;
      const H = 36;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 15, 29, 8, 4, 2, '#94a3b8', '#64748b', '#475569');
      px(ctx, 14, 19, OUT, 2, 10);
      drawIsoBox(ctx, 15, 20, 8, 4, 2, '#5cc9bc', '#3b948a', '#2a7068');
      px(ctx, 12, 17, '#f8fafc', 5, 1);
      px(ctx, 15, 18, '#cbd5e1', 4, 1);
      cache.set(key, { canvas: c, ax: 15, ay: 29 });
      return cache.get(key);
    }

    // Berço Aquecido / Incubadora Neonatal (Sala de Parto)
    if (kind === 'incubator') {
      const W = 38;
      const H = 44;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 19, 36, 11, 6, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      drawIsoBox(ctx, 19, 35, 10, 5, 10, '#e2e8f0', '#94a3b8', '#64748b');
      // Colchão rosa/azul bebê e cúpula transparente
      drawIsoBox(ctx, 19, 25, 8, 4, 2, '#fbcfe8', '#f472b6', '#db2777');
      drawIsoBox(ctx, 19, 23, 9, 4, 7, '#bae6fd', '#7dd3fc', '#38bdf8');
      px(ctx, 15, 18, '#e0f2fe', 7, 3);
      px(ctx, 22, 29, '#4ade80', 2, 2); // Display temperatura
      cache.set(key, { canvas: c, ax: 19, ay: 35 });
      return cache.get(key);
    }

    // Árvore Frondosa da Pracinha (estilo Imagem 4!)
    if (kind === 'tree') {
      const W = 44;
      const H = 64;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 22, 54, 12, 6, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      // Tronco
      drawIsoBox(ctx, 22, 53, 3, 2, 16, '#7c5338', '#5c3c27', '#422a1b');
      // Copa em 3 camadas voxel/pixel art
      drawIsoBox(ctx, 22, 39, 13, 7, 10, '#4eb043', '#368a30', '#276923');
      drawIsoBox(ctx, 22, 30, 10, 5, 9, '#62c44f', '#449e39', '#317a29');
      drawIsoBox(ctx, 22, 21, 6, 3, 6, '#82db67', '#5cb84b', '#419434');
      cache.set(key, { canvas: c, ax: 22, ay: 53 });
      return cache.get(key);
    }

    // Banco de Praça
    if (kind === 'bench') {
      const W = 38;
      const H = 34;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 19, 27, 11, 5, 5, '#b07b4f', '#805633', '#5c3d22');
      drawIsoBox(ctx, 16, 22, 9, 2, 6, '#c78f5f', '#94653d', '#6e492a');
      cache.set(key, { canvas: c, ax: 19, ay: 27 });
      return cache.get(key);
    }

    // Poste de Luz da Pracinha / Estacionamento
    if (kind === 'lamp_post') {
      const W = 24;
      const H = 56;
      const { c, ctx } = makeCanvas(W, H);
      px(ctx, 10, 47, OUT, 4, 3);
      px(ctx, 11, 14, OUT, 2, 34);
      px(ctx, 11, 15, '#475569', 1, 32);
      px(ctx, 8, 8, OUT, 8, 8);
      px(ctx, 9, 9, '#fef08a', 6, 6);
      px(ctx, 10, 10, '#ffffff', 3, 3);
      cache.set(key, { canvas: c, ax: 12, ay: 48 });
      return cache.get(key);
    }

    // Fonte / Chafariz da Pracinha
    if (kind === 'fountain') {
      const W = 48;
      const H = 40;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 24, 31, 16, 8, 6, '#cbd5e1', '#94a3b8', '#64748b');
      drawIsoBox(ctx, 24, 25, 13, 6, 1, '#38bdf8', '#0284c7', '#0369a1', false);
      drawIsoBox(ctx, 24, 24, 4, 2, 9, '#e2e8f0', '#94a3b8', '#64748b');
      if (frame % 2 === 0) {
        px(ctx, 21, 12, '#bae6fd', 6, 2);
        px(ctx, 19, 16, '#7dd3fc', 2, 4);
        px(ctx, 27, 16, '#7dd3fc', 2, 4);
      } else {
        px(ctx, 22, 11, '#e0f2fe', 4, 2);
        px(ctx, 18, 18, '#bae6fd', 2, 3);
        px(ctx, 28, 18, '#bae6fd', 2, 3);
      }
      cache.set(key, { canvas: c, ax: 24, ay: 31 });
      return cache.get(key);
    }

    // Ambulância (2x1) & Carros do Estacionamento (2x1)
    if (kind === 'ambulance' || kind === 'car_blue' || kind === 'car_silver') {
      const W = 62;
      const H = 52;
      const { c, ctx } = makeCanvas(W, H);
      const isAmb = kind === 'ambulance';
      const isBlue = kind === 'car_blue';

      drawIsoBox(ctx, 31, 41, 21, 11, 1, 'rgba(0,0,0,0.34)', 'rgba(0,0,0,0.34)', 'rgba(0,0,0,0.34)', false);
      // Rodas
      for (const [wx, wy] of [[18, 37], [32, 44], [43, 37]]) {
        px(ctx, wx, wy - 2, OUT, 4, 5);
        px(ctx, wx + 1, wy - 1, '#334155', 2, 3);
      }

      if (isAmb) {
        // Carroceria branca da Ambulância + faixa vermelha + cabine
        drawIsoBox(ctx, 31, 39, 19, 10, 14, '#f8fafc', '#cbd5e1', '#94a3b8');
        // Faixa vermelha lateral
        for (let i = 0; i < 16; i++) {
          px(ctx, 15 + i, 33 + Math.floor(i / 2), '#e04f5f', 1, 2);
        }
        // Cruz vermelha na lateral
        px(ctx, 21, 29, '#e04f5f', 2, 6);
        px(ctx, 19, 31, '#e04f5f', 6, 2);
        // Para-brisa frontal (SE)
        drawIsoBox(ctx, 41, 32, 6, 4, 6, '#7dd3fc', '#38bdf8', '#0284c7');
        // Sirene piscando no teto
        px(ctx, 33, 21, frame % 2 === 0 ? '#ff3b4e' : '#38bdf8', 3, 2);
        px(ctx, 37, 22, frame % 2 === 0 ? '#38bdf8' : '#ff3b4e', 3, 2);
      } else {
        const bodyTop = isBlue ? '#4f8fd4' : '#cbd5e1';
        const bodyL = isBlue ? '#386da8' : '#94a3b8';
        const bodyR = isBlue ? '#285282' : '#64748b';
        drawIsoBox(ctx, 31, 39, 18, 9, 8, bodyTop, bodyL, bodyR);
        drawIsoBox(ctx, 29, 31, 10, 6, 6, bodyTop, '#7dd3fc', '#38bdf8');
      }
      cache.set(key, { canvas: c, ax: 31, ay: 40 });
      return cache.get(key);
    }

    // Aparelho de Ultrassonografia (Setor de Imagem)
    if (kind === 'ultrasound') {
      const W = 38;
      const H = 46;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 19, 38, 10, 5, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      drawIsoBox(ctx, 19, 37, 9, 5, 14, '#dfe7ee', '#aebcc9', '#8e9fad');
      drawIsoBox(ctx, 17, 23, 6, 3, 10, '#cbd5e1', '#8f9eab', '#64748b');
      px(ctx, 13, 14, '#0c2338', 9, 7);
      px(ctx, 15, 16, frame % 2 === 0 ? '#7dd3fc' : '#38bdf8', 5, 3); // Imagem ecográfica
      px(ctx, 25, 22, '#3fb8af', 2, 4); // Transdutor
      cache.set(key, { canvas: c, ax: 19, ay: 37 });
      return cache.get(key);
    }

    // Bancada de Laboratório (Microscópio + Tubos de Ensaio)
    if (kind === 'lab_bench') {
      const W = 46;
      const H = 44;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 23, 35, 16, 8, 12, '#eef3f7', '#b8c7d4', '#94a5b5');
      // Microscópio
      drawIsoBox(ctx, 17, 23, 4, 2, 3, '#334155', '#1e293b', '#0f172a');
      px(ctx, 16, 13, '#64748b', 3, 8);
      px(ctx, 17, 13, '#94a3b8', 4, 2);
      // Rack de tubos de ensaio coloridos
      px(ctx, 24, 17, '#64748b', 8, 5);
      px(ctx, 25, 16, '#e04f5f', 1, 4);
      px(ctx, 27, 16, '#38bdf8', 1, 4);
      px(ctx, 29, 16, '#4ade80', 1, 4);
      px(ctx, 31, 16, '#facc15', 1, 4);
      cache.set(key, { canvas: c, ax: 23, ay: 35 });
      return cache.get(key);
    }

    // Geladeira de Amostras / Reagentes (Laboratório)
    if (kind === 'lab_fridge') {
      const W = 38;
      const H = 54;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 19, 45, 11, 6, 26, '#f1f5f9', '#cbd5e1', '#94a3b8');
      px(ctx, 21, 22, '#0ea5e9', 6, 14);
      px(ctx, 22, 24, '#bae6fd', 4, 10);
      px(ctx, 22, 27, '#e04f5f', 3, 2);
      cache.set(key, { canvas: c, ax: 19, ay: 45 });
      return cache.get(key);
    }

    // Prateleira de Farmácia (Medicamentos e Materiais)
    if (kind === 'pharmacy_shelf') {
      const W = 40;
      const H = 54;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 20, 45, 12, 6, 26, '#c7a479', '#997b54', '#785e3e');
      for (let row = 0; row < 3; row++) {
        const y = 23 + row * 6;
        px(ctx, 21, y, '#1e293b', 9, 4);
        px(ctx, 22, y + 1, row === 0 ? '#4ade80' : '#38bdf8', 2, 2);
        px(ctx, 25, y + 1, '#f4c55b', 2, 2);
        px(ctx, 28, y + 1, '#e04f5f', 2, 2);
      }
      cache.set(key, { canvas: c, ax: 20, ay: 45 });
      return cache.get(key);
    }

    // Mesa de Refeitório (com bandejas)
    if (kind === 'dining_table') {
      const W = 46;
      const H = 40;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 23, 32, 15, 8, 10, '#e5c191', '#b89465', '#96764d');
      px(ctx, 16, 17, '#38bdf8', 5, 3);
      px(ctx, 25, 19, '#f97316', 5, 3);
      px(ctx, 18, 18, '#f8fafc', 2, 1);
      px(ctx, 27, 20, '#f8fafc', 2, 1);
      cache.set(key, { canvas: c, ax: 23, ay: 32 });
      return cache.get(key);
    }

    // Fogão Industrial (Cozinha)
    if (kind === 'kitchen_stove') {
      const W = 44;
      const H = 42;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 22, 34, 14, 7, 13, '#cbd5e1', '#94a3b8', '#64748b');
      // Bocas de fogão e panelas
      px(ctx, 16, 17, '#1e293b', 5, 3);
      px(ctx, 23, 19, '#1e293b', 5, 3);
      drawIsoBox(ctx, 19, 18, 4, 2, 4, '#94a3b8', '#64748b', '#475569');
      drawIsoBox(ctx, 26, 20, 4, 2, 3, '#cbd5e1', '#94a3b8', '#64748b');
      px(ctx, 23, 27, '#0f172a', 6, 4); // Forno
      cache.set(key, { canvas: c, ax: 22, ay: 34 });
      return cache.get(key);
    }

    // Balança / Aparelho de Sinais Vitais (Triagem)
    if (kind === 'vitals_scale') {
      const W = 28;
      const H = 42;
      const { c, ctx } = makeCanvas(W, H);
      drawIsoBox(ctx, 14, 34, 7, 4, 2, '#94a3b8', '#64748b', '#475569');
      px(ctx, 13, 14, OUT, 2, 19);
      px(ctx, 13, 15, '#cbd5e1', 1, 17);
      drawIsoBox(ctx, 14, 15, 4, 2, 4, '#334155', '#1e293b', '#0f172a');
      px(ctx, 12, 11, '#4ade80', 4, 2);
      cache.set(key, { canvas: c, ax: 14, ay: 34 });
      return cache.get(key);
    }

    if (kind === 'rubble' || kind === 'crate') {
      const W = 36;
      const H = 32;
      const { c, ctx } = makeCanvas(W, H);
      if (kind === 'crate') {
        drawIsoBox(ctx, 18, 26, 9, 5, 11, '#a37748', '#7d5934', '#5e4124');
        px(ctx, 13, 19, '#5e4124', 10, 1);
      } else {
        // Entulho + vinhas (Image 1 & 5)
        drawIsoBox(ctx, 15, 25, 8, 4, 4, '#7d776b', '#5e594f', '#47433b');
        drawIsoBox(ctx, 21, 23, 5, 3, 6, '#948d7e', '#6e685c', '#544f46');
        px(ctx, 14, 18, '#468a39', 4, 2);
      }
      cache.set(key, { canvas: c, ax: 18, ay: 26 });
      return cache.get(key);
    }

    if (kind === 'breaker_off' || kind === 'breaker_on') {
      const W = 32;
      const H = 40;
      const { c, ctx } = makeCanvas(W, H);
      const isOn = kind === 'breaker_on';
      drawIsoBox(ctx, 16, 33, 8, 4, 18, '#6f7c8a', '#4d5863', '#38414a');
      px(ctx, 17, 19, '#20262e', 5, 7);
      px(ctx, 18, 20, isOn ? '#4ef28b' : '#ff3d4d', 2, 2);
      px(ctx, 18, 23, '#f4c55b', 3, 2);
      cache.set(key, { canvas: c, ax: 16, ay: 33 });
      return cache.get(key);
    }

    // Itens coletáveis no mapa (Image 5)
    if (kind.startsWith('pickup_')) {
      const W = 24;
      const H = 24;
      const { c, ctx } = makeCanvas(W, H);
      const bob = frame % 2 === 1 ? -1 : 0;
      drawIsoBox(ctx, 12, 19, 6, 3, 1, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.28)', false);
      const icon = getItemIcon(kind.replace('pickup_', ''));
      ctx.drawImage(icon, 4, 2 + bob);
      cache.set(key, { canvas: c, ax: 12, ay: 18 });
      return cache.get(key);
    }

    const fallback = makeCanvas(24, 24);
    cache.set(key, { canvas: fallback.c, ax: 12, ay: 12 });
    return cache.get(key);
  }

  // Ícones 16x16 para Hotbar e Coletáveis (Image 4 & 5)
  function getItemIcon(itemId) {
    const key = `icon_${itemId}`;
    if (cache.has(key)) return cache.get(key);
    const { c, ctx } = makeCanvas(16, 16);

    if (itemId === 'clipboard') {
      px(ctx, 3, 2, OUT, 10, 13);
      px(ctx, 4, 3, '#a87846', 8, 11);
      px(ctx, 6, 1, '#94a3b8', 4, 3);
      px(ctx, 5, 5, '#f8fafc', 6, 8);
      px(ctx, 6, 7, '#3fb8af', 4, 1);
      px(ctx, 6, 9, '#64748b', 4, 1);
      px(ctx, 6, 11, '#64748b', 3, 1);
    } else if (itemId === 'flashlight') {
      px(ctx, 2, 7, OUT, 11, 5);
      px(ctx, 3, 8, '#475569', 6, 3);
      px(ctx, 9, 7, OUT, 5, 5);
      px(ctx, 10, 8, '#94a3b8', 3, 3);
      px(ctx, 13, 8, '#fde047', 1, 3);
    } else if (itemId === 'keycard') {
      px(ctx, 2, 4, OUT, 12, 8);
      px(ctx, 3, 5, '#f4c55b', 10, 6);
      px(ctx, 4, 6, '#1e293b', 8, 2);
      px(ctx, 4, 9, '#38bdf8', 3, 1);
    } else if (itemId === 'medkit') {
      px(ctx, 2, 4, OUT, 12, 10);
      px(ctx, 6, 2, OUT, 4, 2);
      px(ctx, 3, 5, '#f1f5f9', 10, 8);
      px(ctx, 7, 6, '#e04f5f', 2, 6);
      px(ctx, 5, 8, '#e04f5f', 6, 2);
    } else if (itemId === 'coffee') {
      px(ctx, 4, 5, OUT, 8, 9);
      px(ctx, 5, 6, '#f8fafc', 6, 7);
      px(ctx, 5, 8, '#92400e', 6, 4);
      px(ctx, 12, 7, OUT, 2, 4);
      px(ctx, 6, 2, '#cbd5e1', 1, 2);
      px(ctx, 9, 3, '#cbd5e1', 1, 2);
    } else if (itemId === 'oldkey') {
      px(ctx, 2, 5, OUT, 6, 6);
      px(ctx, 3, 6, '#d49a38', 4, 4);
      px(ctx, 4, 7, '#0f172a', 2, 2);
      px(ctx, 8, 7, '#d49a38', 6, 2);
      px(ctx, 11, 9, '#d49a38', 2, 2);
    } else if (itemId === 'ledger') {
      px(ctx, 3, 2, OUT, 10, 12);
      px(ctx, 4, 3, '#7c3f2c', 8, 10);
      px(ctx, 5, 4, '#ebd9b4', 6, 8);
      px(ctx, 6, 6, '#8c3b46', 4, 2);
    } else if (itemId === 'stethoscope' || itemId === 'kit_exame') {
      px(ctx, 4, 3, '#38bdf8', 2, 5);
      px(ctx, 10, 3, '#38bdf8', 2, 5);
      px(ctx, 5, 8, '#38bdf8', 6, 2);
      px(ctx, 7, 10, '#94a3b8', 2, 3);
      px(ctx, 6, 12, '#cbd5e1', 4, 3);
      if (itemId === 'kit_exame') {
        px(ctx, 12, 9, OUT, 3, 6);
        px(ctx, 13, 10, '#fde047', 1, 2);
        px(ctx, 13, 12, '#475569', 1, 2);
      }
    } else if (itemId === 'case_sheet') {
      px(ctx, 2, 2, OUT, 12, 13);
      px(ctx, 3, 3, '#0f4c5c', 10, 11);
      px(ctx, 4, 4, '#f8fafc', 8, 9);
      px(ctx, 5, 2, '#3fb8af', 6, 2);
      px(ctx, 5, 6, '#3fb8af', 6, 1);
      px(ctx, 5, 8, '#e04f5f', 4, 1);
      px(ctx, 5, 10, '#64748b', 6, 1);
    } else if (itemId === 'kit_emergencia') {
      px(ctx, 1, 4, OUT, 14, 10);
      px(ctx, 5, 2, OUT, 6, 2);
      px(ctx, 2, 5, '#dc2626', 12, 8);
      px(ctx, 7, 6, '#ffffff', 2, 6);
      px(ctx, 5, 8, '#ffffff', 6, 2);
    } else if (itemId === 'epi_completo') {
      px(ctx, 2, 3, OUT, 12, 6);
      px(ctx, 3, 4, '#38bdf8', 10, 4);
      px(ctx, 4, 5, '#bae6fd', 3, 2);
      px(ctx, 9, 5, '#bae6fd', 3, 2);
      px(ctx, 4, 9, OUT, 8, 5);
      px(ctx, 5, 10, '#e2e8f0', 6, 3);
      px(ctx, 6, 11, '#3fb8af', 4, 1);
    } else if (itemId === 'tablet_hosp') {
      px(ctx, 3, 1, OUT, 10, 14);
      px(ctx, 4, 2, '#334155', 8, 12);
      px(ctx, 5, 3, '#0ea5e9', 6, 8);
      px(ctx, 5, 7, '#7dd3fc', 2, 1);
      px(ctx, 7, 5, '#ffffff', 1, 3);
      px(ctx, 8, 7, '#7dd3fc', 2, 1);
      px(ctx, 7, 12, '#cbd5e1', 2, 1);
    } else if (itemId === 'radio_prof') {
      px(ctx, 10, 1, OUT, 2, 5);
      px(ctx, 4, 5, OUT, 8, 10);
      px(ctx, 5, 6, '#1e293b', 6, 8);
      px(ctx, 6, 7, '#4ade80', 2, 2);
      px(ctx, 6, 10, '#64748b', 4, 1);
      px(ctx, 6, 12, '#64748b', 4, 1);
    } else if (itemId === 'chaves_servico') {
      px(ctx, 3, 3, OUT, 5, 5);
      px(ctx, 4, 4, '#f4c55b', 3, 3);
      px(ctx, 5, 5, '#0f172a', 1, 1);
      px(ctx, 7, 6, '#f4c55b', 6, 2);
      px(ctx, 11, 8, '#f4c55b', 2, 2);
      px(ctx, 5, 8, OUT, 3, 6);
      px(ctx, 6, 9, '#cbd5e1', 1, 4);
      px(ctx, 7, 11, '#cbd5e1', 2, 2);
    } else if (itemId === 'kit_evacuacao') {
      px(ctx, 2, 6, OUT, 12, 6);
      px(ctx, 3, 7, '#f97316', 7, 4);
      px(ctx, 10, 6, OUT, 4, 6);
      px(ctx, 11, 7, '#fef08a', 2, 4);
      px(ctx, 4, 4, '#38bdf8', 3, 2);
    } else if (itemId === 'kit_conforto') {
      px(ctx, 3, 4, OUT, 6, 10);
      px(ctx, 4, 5, '#f4c55b', 4, 8);
      px(ctx, 4, 4, '#92400e', 4, 2);
      px(ctx, 9, 7, OUT, 5, 7);
      px(ctx, 10, 8, '#e2e8f0', 3, 5);
      px(ctx, 10, 10, '#3fb8af', 3, 1);
    }

    cache.set(key, c);
    return c;
  }

  // Personagens Isométricos em Pixel Art (Estilo Imagem 2: contornos escuros, jaleco, touca, estetoscópio)
  const CHAR_PRESETS = {
    nurse: {
      name: 'Enf. Clara',
      role: 'Enfermeira de Plantão',
      skin: '#f0bfa0',
      skinShade: '#cf9775',
      hair: '#d99a3b',
      coat: '#f4f7fb',
      coatShade: '#cad5e2',
      pants: '#3a7ca5',
      cap: true,
      glasses: false,
      tool: 'clipboard',
      desc: 'Ágil nas enfermarias. Conhece os pacientes e o posto de triagem.',
    },
    doctor: {
      name: 'Dr. Henrique',
      role: 'Médico Plantonista',
      skin: '#e0ab89',
      skinShade: '#be8462',
      hair: '#4d3627',
      coat: '#ffffff',
      coatShade: '#cdd8e3',
      pants: '#2b394a',
      cap: false,
      glasses: true,
      tool: 'stethoscope',
      desc: 'Especialista em diagnóstico. Acesso rápido ao painel de Tomografia e Raio-X.',
    },
    tech: {
      name: 'Téc. Mateus',
      role: 'Técnico de Manutenção',
      skin: '#c4865c',
      skinShade: '#9c633e',
      hair: '#22262e',
      coat: '#3f6e78',
      coatShade: '#2a4c54',
      pants: '#242d38',
      cap: 'visor',
      glasses: false,
      tool: 'flashlight',
      desc: 'Responsável pela infraestrutura elétrica, equipamentos de imagem e pátio de ambulâncias.',
    },
    npc_doctor_f: {
      name: 'Dra. Helena',
      role: 'Médica Chefe',
      skin: '#945f3e',
      skinShade: '#704429',
      hair: '#1e1b18',
      coat: '#f8fafc',
      coatShade: '#cbd5e1',
      pants: '#34698c',
      cap: false,
      glasses: false,
    },
    npc_reception: {
      name: 'Sofia',
      role: 'Recepcionista',
      skin: '#eab594',
      skinShade: '#c78c6a',
      hair: '#6b3328',
      coat: '#489e97',
      coatShade: '#327570',
      pants: '#263140',
      cap: false,
      glasses: true,
    },
    npc_patient: {
      name: 'Sr. Valdo',
      role: 'Familiar em Crise',
      skin: '#e3b291',
      skinShade: '#bf8b69',
      hair: '#b8c0c8',
      coat: '#7ac2db',
      coatShade: '#569bb5',
      pants: '#4e8ca3',
      cap: false,
      glasses: false,
    },
    npc_celia: {
      name: 'Dona Célia Nunes',
      role: 'Paciente (69 anos)',
      skin: '#dfb195',
      skinShade: '#b8876b',
      hair: '#d8dee9',
      coat: '#6ab0c9',
      coatShade: '#4a89a1',
      pants: '#43657a',
      cap: false,
      glasses: true,
    },
    npc_director: {
      name: 'Otávio Reis',
      role: 'Diretor Administrativo',
      skin: '#e0ab89',
      skinShade: '#b98260',
      hair: '#2c3038',
      coat: '#2b3648',
      coatShade: '#1d2533',
      pants: '#171d26',
      cap: false,
      glasses: true,
    },
    lab_spec: {
      name: 'Bioméd. Ana',
      role: 'Diagnóstico e Laboratório',
      skin: '#d9a17c',
      skinShade: '#b37b56',
      hair: '#3b2314',
      coat: '#eef6ff',
      coatShade: '#bfd2e6',
      pants: '#2f526e',
      cap: false,
      glasses: true,
      tool: 'kit_exame',
    },
    psych_social: {
      name: 'Psic. Camila',
      role: 'Saúde Mental e Assistência',
      skin: '#c98e6b',
      skinShade: '#a16b4b',
      hair: '#1f1a1c',
      coat: '#e6dfd5',
      coatShade: '#bfb5a8',
      pants: '#384b5c',
      cap: false,
      glasses: false,
      tool: 'kit_conforto',
    },
  };

  // dir: 'se' (frente-dir), 'sw' (frente-esq), 'ne' (costas-dir), 'nw' (costas-esq)
  // frame: 0 (parado), 1 (passo A), 2 (passo B)
  function getCharacterSprite(presetId, dir = 'se', frame = 0, hasFlashlight = false) {
    const key = `char_${presetId}_${dir}_${frame}_${hasFlashlight ? 1 : 0}`;
    if (cache.has(key)) return cache.get(key);

    const p = CHAR_PRESETS[presetId] || CHAR_PRESETS.nurse;
    const W = 28;
    const H = 38;
    const { c, ctx } = makeCanvas(W, H);

    const facingFront = dir === 'se' || dir === 'sw';
    const flipX = dir === 'sw' || dir === 'nw';
    const bob = frame === 0 ? 0 : -1;
    const legA = frame === 1 ? -2 : frame === 2 ? 2 : 0;
    const legB = -legA;

    // Sombra isométrica sob os pés
    drawIsoBox(ctx, 14, 34, 6, 3, 1, 'rgba(0,0,0,0.32)', 'rgba(0,0,0,0.32)', 'rgba(0,0,0,0.32)', false);

    // Trabalha em buffer temporário para espelhar facilmente (SE <-> SW, NE <-> NW)
    const tmp = makeCanvas(W, H);
    const t = tmp.ctx;

    // Pernas / Sapatos
    px(t, 10, 27 + (legA > 0 ? 1 : 0), OUT, 4, 7);
    px(t, 11, 27 + (legA > 0 ? 1 : 0), p.pants, 2, 5);
    px(t, 11, 32 + (legA > 0 ? 1 : 0), '#1d222b', 2, 1);

    px(t, 15, 27 + (legB > 0 ? 1 : 0), OUT, 4, 7);
    px(t, 16, 27 + (legB > 0 ? 1 : 0), p.pants, 2, 5);
    px(t, 16, 32 + (legB > 0 ? 1 : 0), '#1d222b', 2, 1);

    // Corpo / Jaleco isométrico (Image 2)
    px(t, 8, 17 + bob, OUT, 12, 12);
    px(t, 9, 18 + bob, p.coat, 6, 10);
    px(t, 15, 18 + bob, p.coatShade, 4, 10);

    if (facingFront) {
      // Camisa/gola por baixo + estetoscópio
      px(t, 12, 18 + bob, '#4aa3ba', 3, 5);
      if (presetId === 'nurse' || presetId === 'doctor' || presetId === 'npc_doctor_f') {
        px(t, 11, 18 + bob, '#34495e', 1, 5);
        px(t, 15, 18 + bob, '#34495e', 1, 5);
        px(t, 12, 23 + bob, '#cbd5e1', 3, 1);
      }
    }

    // Braço traseiro / frontal com balanço
    const armShift = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    px(t, 6, 18 + bob - armShift, OUT, 3, 8);
    px(t, 7, 19 + bob - armShift, p.coatShade, 1, 5);
    px(t, 7, 24 + bob - armShift, p.skin, 1, 1);

    px(t, 18, 18 + bob + armShift, OUT, 3, 8);
    px(t, 19, 19 + bob + armShift, p.coat, 1, 5);
    px(t, 19, 24 + bob + armShift, p.skin, 1, 1);

    // Lanterna na mão se ativa
    if (hasFlashlight && facingFront) {
      px(t, 20, 23 + bob + armShift, '#fde047', 2, 2);
    }

    // Cabeça estilo bloco isométrico (Image 2)
    px(t, 8, 6 + bob, OUT, 12, 12);
    px(t, 9, 7 + bob, p.skin, 6, 10);
    px(t, 15, 7 + bob, p.skinShade, 4, 10);

    // Cabelo
    px(t, 9, 7 + bob, p.hair, 10, 3);
    if (!facingFront) {
      px(t, 9, 9 + bob, p.hair, 10, 7);
    } else {
      px(t, 16, 10 + bob, p.hair, 3, 3);
      // Olhos expressivos em pixel art
      px(t, 11, 12 + bob, '#11161d', 1, 2);
      px(t, 14, 12 + bob, '#11161d', 1, 2);
      if (p.glasses) {
        px(t, 10, 12 + bob, '#2b394a', 6, 1);
        px(t, 11, 12 + bob, '#8ad8f5', 1, 1);
        px(t, 14, 12 + bob, '#8ad8f5', 1, 1);
      }
    }

    // Touca de enfermagem com cruz vermelha (Image 2!) ou boné técnico
    if (p.cap === true) {
      px(t, 10, 3 + bob, OUT, 8, 4);
      px(t, 11, 4 + bob, '#ffffff', 6, 2);
      if (facingFront) px(t, 13, 4 + bob, '#e04f5f', 2, 2);
    } else if (p.cap === 'visor') {
      px(t, 9, 5 + bob, OUT, 10, 3);
      px(t, 10, 6 + bob, '#3fb8af', 8, 1);
    }

    // Copia (espelhado se SW ou NW)
    if (flipX) {
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(tmp.c, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(tmp.c, 0, 0);
    }

    cache.set(key, { canvas: c, ax: 14, ay: 34 });
    return cache.get(key);
  }

  // Retrato 44x44 para HUD e Diálogo (cópia pixel-a-pixel imune a descarte de textura GPU)
  function drawPortrait(targetCanvas, presetId) {
    if (!targetCanvas) return;
    const ctx = targetCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);

    // Fundo clínico suave
    ctx.fillStyle = '#1b2836';
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.fillStyle = '#25374a';
    ctx.fillRect(2, 2, targetCanvas.width - 4, targetCanvas.height - 4);

    const sprite = getCharacterSprite(presetId, 'se', 0, false);
    const sw = sprite.canvas.width;
    const sh = sprite.canvas.height;
    const pKey = `portrait_pixels_${presetId}`;
    let pixels = cache.get(pKey);
    if (!pixels) {
      const sctx = sprite.canvas.getContext('2d');
      const img = sctx.getImageData(0, 0, sw, sh).data;
      pixels = [];
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          const a = img[i + 3];
          if (a === 0) continue;
          pixels.push([
            x,
            y,
            a < 255
              ? `rgba(${img[i]},${img[i + 1]},${img[i + 2]},${(a / 255).toFixed(2)})`
              : `rgb(${img[i]},${img[i + 1]},${img[i + 2]})`,
          ]);
        }
      }
      cache.set(pKey, pixels);
    }

    const scale = targetCanvas.width >= 56 ? 2 : 1.5;
    const dw = Math.round(sw * scale);
    const dh = Math.round(sh * scale);
    const dx = Math.round((targetCanvas.width - dw) / 2);
    const dy = Math.round(targetCanvas.height - dh + 6);
    const pw = Math.ceil(scale);

    for (let i = 0; i < pixels.length; i++) {
      const [pxX, pxY, col] = pixels[i];
      ctx.fillStyle = col;
      ctx.fillRect(dx + Math.floor(pxX * scale), dy + Math.floor(pxY * scale), pw, pw);
    }
  }

  G.sprites = {
    TILE_W,
    TILE_H,
    HALF_W,
    HALF_H,
    CHAR_PRESETS,
    getFloorTile,
    getWallSprite,
    getDoorSprite,
    getPropSprite,
    getItemIcon,
    getCharacterSprite,
    drawPortrait,
  };
})(window);
