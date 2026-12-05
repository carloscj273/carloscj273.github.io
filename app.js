/**
 * ESPECIFICAÇÃO DE ARQUITETURA E ENGENHARIA DE SOFTWARE
 * Comportamentos de Interface, Roteamento Físico e Apresentação
 * Carlos Alberto - Portfólio Institucional
 */

document.addEventListener('DOMContentLoaded', () => {
  initStochasticOrb();
  initProjectCarousel();
  initDimensionalFilter();
  initGalleryPagination();
  initMobileTooltips();
  initContactForm();
  initContactDataStreams();
  initNavDropdowns();
  initProjectShowcase();

});

/* ==========================================================================
   1. ORBE ESTOCÁSTICO MATEMÁTICO (CANVAS NA PÁGINA INICIAL)
   Malha geométrica sutil com nós oscilantes simbolizando matrizes de covariância
   ========================================================================== */

function initStochasticOrb() {
  const canvas = document.getElementById('stochastic-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = 0, height = 0;
  let mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000 };

  // 1. NÓS DA MALHA ESTOCÁSTICA
  const numNodes = 110;
  const nodes = [];
  const maxDistance = 165;

  for (let i = 0; i < numNodes; i++) {
    nodes.push({
      x: Math.random() * (window.innerWidth || 1200),
      y: Math.random() * (window.innerHeight || 800),
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      baseRadius: Math.random() * 1.8 + 1.2,
      phase: Math.random() * Math.PI * 2
    });
  }

  function resize() {
    const prevWidth = width;
    const prevHeight = height;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    if (ctx.resetTransform) {
      ctx.resetTransform();
    } else {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    ctx.scale(dpr, dpr);

    // Se a resolução mudar significativamente (ex: zoom do navegador), redistribui proporcionalmente
    if (prevWidth > 0 && prevHeight > 0 && (width !== prevWidth || height !== prevHeight)) {
      const rx = width / prevWidth;
      const ry = height / prevHeight;
      nodes.forEach(n => {
        n.x = Math.min(Math.max(n.x * rx, 0), width);
        n.y = Math.min(Math.max(n.y * ry, 0), height);
      });
    }
  }

  window.addEventListener('resize', resize);
  if (window.matchMedia) {
    try {
      window.matchMedia(`(resolution: ${window.devicePixelRatio}dpr)`).addEventListener('change', resize);
    } catch (e) {}
  }
  resize();

  window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.targetX = e.clientX - rect.left;
    mouse.targetY = e.clientY - rect.top;
  });

  window.addEventListener('mouseleave', () => {
    mouse.targetX = -1000;
    mouse.targetY = -1000;
  });

  // 3. ORBES AZUIS VIVOS (SISTEMA DE TRANSIÇÃO ESTOCÁSTICA DINÂMICA)
  // Orbes com vida própria transitando fluidamente entre orbes cinzas (interligadas ou livres).
  // Após 4 transições/movimentações de nós, fixam-se como estrelas e fazem fade-out por 5s.
  let activeMaxDistance = maxDistance;
  const livingOrbs = [];
  let nextOrbId = 1;
  let spawnCooldown = 1.0;

  function selectNextNode(currentNodeIdx, prevNodeIdx) {
    const currentNode = nodes[currentNodeIdx];
    if (!currentNode) return Math.floor(Math.random() * numNodes);

    const candidatesConnected = [];
    const candidatesUnconnected = [];

    for (let i = 0; i < numNodes; i++) {
      if (i === currentNodeIdx || i === prevNodeIdx) continue;
      const target = nodes[i];
      const dx = target.x - currentNode.x;
      const dy = target.y - currentNode.y;
      const dist = Math.hypot(dx, dy);

      // Limite para nós interligados (com linhas visíveis no canvas)
      if (dist < activeMaxDistance) {
        candidatesConnected.push({ index: i, dist });
      } else if (dist < activeMaxDistance * 2.6) {
        // Nós não interligados (transição livre pelo vácuo entre nós)
        candidatesUnconnected.push({ index: i, dist });
      }
    }

    // Probabilidade equilibrada: 50% interligadas, 50% livres não-interligadas
    const preferConnected = Math.random() < 0.5;
    if (preferConnected && candidatesConnected.length > 0) {
      return candidatesConnected[Math.floor(Math.random() * candidatesConnected.length)].index;
    } else if (candidatesUnconnected.length > 0) {
      return candidatesUnconnected[Math.floor(Math.random() * candidatesUnconnected.length)].index;
    } else if (candidatesConnected.length > 0) {
      return candidatesConnected[Math.floor(Math.random() * candidatesConnected.length)].index;
    }

    // Fallback para qualquer outro nó
    let fallback = Math.floor(Math.random() * numNodes);
    let attempts = 0;
    while ((fallback === currentNodeIdx || fallback === prevNodeIdx) && attempts < 10) {
      fallback = Math.floor(Math.random() * numNodes);
      attempts++;
    }
    return fallback;
  }

  function spawnLivingOrb(initialHops = 0, initialProgress = 0) {
    const startNode = Math.floor(Math.random() * numNodes);
    const targetNode = selectNextNode(startNode, -1);
    const nA = nodes[startNode];
    const nB = nodes[targetNode];
    const dist = (nA && nB) ? Math.hypot(nB.x - nA.x, nB.y - nA.y) : 120;
    
    // Duração do pulo ajustada para fluidez calma, lenta e orgânica (2.6s a 4.5s)
    const duration = Math.max(2.6, Math.min(4.5, 2.0 + (dist / 110) * 1.8));
    const curveOffset = (Math.random() - 0.5) * Math.min(dist * 0.35, 42);

    livingOrbs.push({
      id: nextOrbId++,
      currentNodeIndex: startNode,
      targetNodeIndex: targetNode,
      previousNodeIndex: -1,
      hopsCompleted: initialHops, // 0..4
      maxHops: 4,                 // Exatamente 4 transições requeridas
      progress: initialProgress,
      duration: duration,
      curveOffset: curveOffset,
      state: initialProgress > 0 ? 'traveling' : 'spawning',
      spawnTimer: 0,
      spawnDuration: 0.6,         // Fade-in inicial sutil
      starTimer: 0,
      starDuration: 5.0,          // Exatamente 5s de fade-out como estrela fixa
      finalNodeIndex: -1,
      seed: Math.random() * Math.PI * 2,
      trail: [],
      x: nA ? nA.x : 0,
      y: nA ? nA.y : 0
    });
  }

  // Inicializa 3 orbes vivos com estágios escalonados para visualização imediata
  spawnLivingOrb(0, 0.1);
  spawnLivingOrb(1, 0.4);
  spawnLivingOrb(2, 0.7);

  let time = 0;
  let lastTime = performance.now();

  function animate(currentTime = performance.now()) {
    const elapsed = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    const dt = Math.min(Math.max(elapsed, 0.001), 0.05);
    const dtFactor = dt * 60; // Normalizado em 60fps para telas de qualquer taxa de atualização

    time += 0.004 * dtFactor;
    ctx.clearRect(0, 0, width, height);

    mouse.x += (mouse.targetX - mouse.x) * (0.05 * dtFactor);
    mouse.y += (mouse.targetY - mouse.y) * (0.05 * dtFactor);

    // Identificar dinamicamente os limites do palco de conteúdo (.home-hero-stage ou .home-stage)
    const stageEl = document.querySelector('.home-hero-stage') || document.querySelector('.home-stage');
    let stageLeft = (width - Math.min(width, 1440)) / 2;
    let stageWidth = Math.min(width, 1440);

    if (stageEl) {
      const sRect = stageEl.getBoundingClientRect();
      if (sRect.width > 0) {
        stageLeft = sRect.left;
        stageWidth = sRect.width;
      }
    }

    // Fator de escala adaptativo para zoom (50% a 200%) e monitores ultrawide / 4K
    let zoomScale = 1.0;
    if (width > 2000) {
      // Zoom out (50% - 75%) ou resoluções elevadas: expande suavemente as órbitas e tipografia
      zoomScale = Math.min(1.35, 1.0 + (width - 2000) * 0.0002);
    } else if (width < 1100 || height < 680) {
      // Zoom in (150% - 200%) ou telas compactas: contrai para manter tudo visível sem cortar
      zoomScale = Math.max(0.72, Math.min(width / 1150, height / 680));
    }

    // O centro dos orbes orbita no lado direito do palco de conteúdo,
    // harmonizando perfeitamente com os 40% do bloco de texto à esquerda
    const centerX = width * 0.5;
    const centerY = height * 0.5;

    // --- A. CURVAS MATEMÁTICAS / FRONTEIRA FINANCEIRA (Fundo Suave) ---
    const waveAmp1 = 32 * zoomScale;
    const waveAmp2 = 18 * zoomScale;
    const waveAmp3 = 40 * zoomScale;
    const waveAmp4 = 22 * zoomScale;

    ctx.beginPath();
    ctx.moveTo(0, height * 0.62);
    for (let x = 0; x <= width; x += 15) {
      const y = height * 0.62 + 
                Math.sin(x * 0.0035 + time * 0.7) * waveAmp1 + 
                Math.cos(x * 0.007 - time * 0.4) * waveAmp2;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, height * 0.76);
    for (let x = 0; x <= width; x += 15) {
      const y = height * 0.76 + 
                Math.sin(x * 0.0045 - time * 0.5) * waveAmp3 + 
                Math.cos(x * 0.0025 + time * 0.3) * waveAmp4;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.09)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // --- B. NÓS ESTOCÁSTICOS DA MALHA ---
    activeMaxDistance = maxDistance * Math.min(zoomScale, 1.2);
    for (let i = 0; i < numNodes; i++) {
      const n = nodes[i];

      n.x += (n.vx + Math.sin(time + n.phase) * 0.08) * dtFactor;
      n.y += (n.vy + Math.cos(time + n.phase) * 0.08) * dtFactor;

      // Interação com o mouse
      const dxMouse = n.x - mouse.x;
      const dyMouse = n.y - mouse.y;
      const distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);
      if (distMouse < 130 && distMouse > 0) {
        const force = (130 - distMouse) / 130;
        n.x += (dxMouse / distMouse) * force * 1.1;
        n.y += (dyMouse / distMouse) * force * 1.1;
      }

      if (n.x < -30) { n.x = -30; n.vx *= -1; }
      if (n.x > width + 30) { n.x = width + 30; n.vx *= -1; }
      if (n.y < -30) { n.y = -30; n.vy *= -1; }
      if (n.y > height + 30) { n.y = height + 30; n.vy *= -1; }

      // Conexões da malha
      for (let j = i + 1; j < numNodes; j++) {
        const n2 = nodes[j];
        const dx = n.x - n2.x;
        const dy = n.y - n2.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < activeMaxDistance) {
          const alpha = (1 - dist / activeMaxDistance) * 0.22;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(n2.x, n2.y);
          ctx.strokeStyle = 'rgba(100, 116, 139, ' + alpha + ')';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      const pulse = Math.sin(time * 2.5 + n.phase) * 0.4 + 1;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.baseRadius * pulse * Math.min(zoomScale, 1.25), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
      ctx.fill();
    }

    // --- C. PACOTES DE DADOS EM TRANSIÇÃO ENTRE NÓS DA MALHA ---
    spawnCooldown -= dt;
    const travelingCount = livingOrbs.filter(o => o.state !== 'settling' && o.state !== 'dead').length;
    if (travelingCount < 6 && spawnCooldown <= 0) {
      spawnLivingOrb(0, 0);
      spawnCooldown = travelingCount < 2 ? (1.0 + Math.random() * 1.0) : (3.5 + Math.random() * 3.5);
    }

    for (let i = livingOrbs.length - 1; i >= 0; i--) {
      const orb = livingOrbs[i];

      if (orb.state === 'spawning') {
        orb.spawnTimer += dt;
        if (orb.spawnTimer >= orb.spawnDuration) {
          orb.state = 'traveling';
        }
      }

      if (orb.state === 'traveling' || orb.state === 'spawning') {
        const nA = nodes[orb.currentNodeIndex];
        const nB = nodes[orb.targetNodeIndex];

        if (!nA || !nB) {
          orb.state = 'dead';
          livingOrbs.splice(i, 1);
          continue;
        }

        orb.progress += dt / orb.duration;

        if (orb.progress >= 1.0) {
          orb.hopsCompleted++;
          orb.progress = 0;

          if (orb.hopsCompleted >= orb.maxHops) {
            orb.state = 'settling';
            orb.finalNodeIndex = orb.targetNodeIndex;
            orb.starTimer = 0;
            orb.trail = [];
          } else {
            orb.previousNodeIndex = orb.currentNodeIndex;
            orb.currentNodeIndex = orb.targetNodeIndex;
            orb.targetNodeIndex = selectNextNode(orb.currentNodeIndex, orb.previousNodeIndex);

            const nextA = nodes[orb.currentNodeIndex];
            const nextB = nodes[orb.targetNodeIndex];
            const nextDist = (nextA && nextB) ? Math.hypot(nextB.x - nextA.x, nextB.y - nextA.y) : 120;
            orb.duration = Math.max(2.6, Math.min(4.5, 2.0 + (nextDist / 110) * 1.8));
            orb.curveOffset = (Math.random() - 0.5) * Math.min(nextDist * 0.35, 42);
          }
        }

        if (orb.state === 'traveling' || orb.state === 'spawning') {
          const curA = nodes[orb.currentNodeIndex];
          const curB = nodes[orb.targetNodeIndex];
          if (!curA || !curB) continue;

          const mx = (curA.x + curB.x) * 0.5;
          const my = (curA.y + curB.y) * 0.5;
          const dx = curB.x - curA.x;
          const dy = curB.y - curA.y;
          const dLen = Math.hypot(dx, dy);

          let nx = 0, ny = 0;
          if (dLen > 0.001) {
            nx = -dy / dLen;
            ny = dx / dLen;
          }
          const cx = mx + nx * orb.curveOffset;
          const cy = my + ny * orb.curveOffset;

          const p = Math.max(0, Math.min(1, orb.progress));
          const ep = p * p * (3 - 2 * p);

          const inv = 1 - ep;
          const px = inv * inv * curA.x + 2 * inv * ep * cx + ep * ep * curB.x;
          const py = inv * inv * curA.y + 2 * inv * ep * cy + ep * ep * curB.y;
          orb.x = px;
          orb.y = py;

          orb.trail.push({ x: px, y: py });
          if (orb.trail.length > 8) orb.trail.shift();

          let orbAlpha = 1.0;
          if (orb.state === 'spawning') {
            orbAlpha = Math.min(1.0, orb.spawnTimer / orb.spawnDuration);
          }

          if (orb.trail.length > 1) {
            for (let t = 0; t < orb.trail.length - 1; t++) {
              const pt1 = orb.trail[t];
              const pt2 = orb.trail[t + 1];
              const ratio = (t + 1) / orb.trail.length;
              ctx.beginPath();
              ctx.moveTo(pt1.x, pt1.y);
              ctx.lineTo(pt2.x, pt2.y);
              ctx.strokeStyle = 'rgba(56, 189, 248, ' + (ratio * 0.28 * orbAlpha) + ')';
              ctx.lineWidth = (ratio * 1.8 + 0.6) * Math.min(zoomScale, 1.25);
              ctx.lineCap = 'round';
              ctx.stroke();
            }
          }

          const breath = 1.0 + Math.sin(time * 5 + orb.seed) * 0.1;
          const rBase = 2.0 * Math.min(zoomScale, 1.25) * breath;

          ctx.beginPath();
          ctx.arc(px, py, rBase, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, ' + (0.45 * orbAlpha) + ')';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(px, py, rBase * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(240, 249, 255, ' + (0.75 * orbAlpha) + ')';
          ctx.fill();
        }
      }

      // Dissipação limpa no nó de destino (sem efeito de estrela)
      if (orb.state === 'settling') {
        const targetNode = nodes[orb.finalNodeIndex];
        if (!targetNode) {
          livingOrbs.splice(i, 1);
          continue;
        }
        orb.starTimer += dt;
        const remainingRatio = Math.max(0, 1.0 - orb.starTimer / 2.0);
        if (remainingRatio <= 0) {
          orb.state = 'dead';
          livingOrbs.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(targetNode.x, targetNode.y, 2.8 * Math.min(zoomScale, 1.25), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, ' + (0.45 * remainingRatio) + ')';
        ctx.fill();
      }
    }

    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
}

/* ==========================================================================
   2. CARROSSEL CONTÍNUO NA PÁGINA INICIAL (PÁGINA 2)
   Velocidade calculada, pausa inteligente, retomada em 5s, clique para /projetos/[id]
   ========================================================================== */

/**
 * Helper utilitário de leitura de mídia conforme Item 1 da Página 4 do Manual
 * Faz a leitura da pasta local de imagens do respectivo projeto
 */
window.getProjectMedia = async function(projectId) {
  try {
    const res = await fetch(`/api/media/${encodeURIComponent(projectId)}`);
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.warn('[AVISO] Falha ao consultar endpoint de mídia:', e);
  }

  const slugMap = {
    'emissor-de-nf': 'emissor_nf',
    'umbrax': 'umbrax',
    'relatorio-de-maquineta': 'relatorio_maquineta',
    'relatorio-financeiro': 'relatorio_financeiro',
    'sistema-operacional': 'sistema_operacional'
  };
  const slug = slugMap[projectId] || projectId.replace(/-/g, '_');
  return {
    projectId,
    folderSlug: slug,
    preview: `/assets/imagens_projetos/${slug}/preview.png`,
    screens: [
      `/assets/imagens_projetos/${slug}/tela_01.png`
    ]
  };
};

function initProjectCarousel() {
  const track = document.getElementById('carousel-track');
  const viewport = document.getElementById('carousel-viewport');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const progressBar = document.getElementById('carousel-progress-fill');

  if (!track || !viewport) return;

  let offset = 0;
  let isPaused = false;
  let resumeTimer = null;
  const speed = 0.5;

  const originalCards = Array.from(track.children);
  originalCards.forEach(card => {
    const clone = card.cloneNode(true);
    track.appendChild(clone);
  });

  const getCardWidth = () => {
    if (originalCards[0]) {
      return originalCards[0].getBoundingClientRect().width + 16;
    }
    return 300;
  };

  let cardWidth = getCardWidth();
  let totalOriginalWidth = originalCards.length * cardWidth;

  window.addEventListener('resize', () => {
    cardWidth = getCardWidth();
    totalOriginalWidth = originalCards.length * cardWidth;
  });

  function step() {
    if (!isPaused) {
      offset += speed;
      if (offset >= totalOriginalWidth) {
        offset = 0;
      }
      track.style.transform = `translate3d(-${offset}px, 0, 0)`;

      if (progressBar) {
        const progressPct = ((offset % totalOriginalWidth) / totalOriginalWidth) * 100;
        progressBar.style.left = `${progressPct * 0.75}%`;
      }
    }
    requestAnimationFrame(step);
  }

  requestAnimationFrame(step);

  function pauseMotion() {
    isPaused = true;
    clearTimeout(resumeTimer);
  }

  function scheduleResume() {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      isPaused = false;
    }, 5000);
  }

  viewport.addEventListener('mouseenter', () => {
    pauseMotion();
    track.classList.add('has-focus');
  });

  viewport.addEventListener('mouseleave', () => {
    track.classList.remove('has-focus');
    scheduleResume();
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      pauseMotion();
      cardWidth = getCardWidth();
      offset = Math.max(0, offset - cardWidth);
      track.style.transform = `translate3d(-${offset}px, 0, 0)`;
      scheduleResume();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      pauseMotion();
      cardWidth = getCardWidth();
      offset += cardWidth;
      if (offset >= totalOriginalWidth) offset = 0;
      track.style.transform = `translate3d(-${offset}px, 0, 0)`;
      scheduleResume();
    });
  }

  // Suporte a gestos em telas de toque (Mobile Swipe)
  let touchStartX = 0;
  let touchStartOffset = 0;

  viewport.addEventListener('touchstart', (e) => {
    pauseMotion();
    touchStartX = e.touches[0].clientX;
    touchStartOffset = offset;
  }, { passive: true });

  viewport.addEventListener('touchmove', (e) => {
    const diff = touchStartX - e.touches[0].clientX;
    offset = touchStartOffset + diff;
    if (offset < 0) offset = totalOriginalWidth - 10;
    if (offset >= totalOriginalWidth * 2) offset = 0;
    track.style.transform = `translate3d(-${offset}px, 0, 0)`;
  }, { passive: true });

  viewport.addEventListener('touchend', () => {
    scheduleResume();
  });
}

/* ==========================================================================
   3. FILTRAGEM DIMENSIONAL POR TAGS NA PÁGINA /projetos (PÁGINA 2)
   Reordena/filtra itens de forma instantânea sem recarregar a tela
   ========================================================================== */

function initDimensionalFilter() {
  const filterBtns = document.querySelectorAll('.tag-filter-btn');
  const cards = document.querySelectorAll('.hub-card');
  const countLabel = document.getElementById('catalog-count-label');

  if (filterBtns.length > 0 && cards.length > 0) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const selectedTag = btn.getAttribute('data-tag');
        let visibleCount = 0;

        cards.forEach(card => {
          const itemTags = (card.getAttribute('data-tags') || '').split(' ');
          if (selectedTag === 'all' || itemTags.includes(selectedTag)) {
            card.style.display = 'flex';
            visibleCount++;
          } else {
            card.style.display = 'none';
          }
        });

        if (countLabel) {
          countLabel.textContent = `Exibindo ${visibleCount} de ${cards.length} sistemas em produção`;
        }
      });
    });
  }

  initArchitectureInspector();
}

function initArchitectureInspector() {
  const inspector = document.getElementById('arch-inspector');
  if (!inspector) return;

  const systems = {
    'umbrax': {
      code: 'SYS-01',
      category: 'ENGENHARIA DE DADOS E FINANÇAS QUANTITATIVAS',
      title: 'Dashboard do Mercado Financeiro',
      subtitle: 'Plataforma de inteligência financeira e otimização de portfólios integrada aos dados oficiais da CVM e cotações em tempo real da B3.',
      link: '/projetos/umbrax',
      problem: 'Gestores e analistas gastavam horas coletando planilhas desconexas da CVM e B3, sofrendo com dados desajustados por dividendos e ausência de modelos estatísticos rigorosos para calibrar o risco da carteira.',
      solution: 'Motor em Python e Flask que automatiza o ciclo completo: coleta balanços na CVM e cotações na B3, aplica 7 modelos de otimização (Markowitz, Black-Litterman, Risk Parity e ML), executa simulações de Monte Carlo e valida a integridade contábil pela Lei de Benford.',
      caption: 'TELEMETRIA QUANT — Fronteira Eficiente de Markowitz e Modelos TUNER',
      visualHtml: `
        <div class="prod-thumb-preview-box" style="margin-top: 0; border: none; border-radius: 4px;">
          <a href="/projetos/umbrax" style="display: block; position: relative; overflow: hidden; max-height: 220px;">
            <img src="/assets/imagens_projetos/umbrax/preview.png" alt="U.M.B.R.A.X. Cockpit Quant" style="width: 100%; height: 220px; object-fit: cover; object-position: top; display: block;" />
            
          </a>
        </div>
      `,
      pipeline: [
        { step: '01 · INGESTÃO', title: 'CVM e B3 REST', desc: 'Extração automatizada de balanços oficiais DFP/ITR e séries históricas ajustadas por proventos.' },
        { step: '02 · PROCESSAMENTO', title: 'ETL Pandas / NumPy', desc: 'Saneamento contábil, cálculo de múltiplos fundamentalistas e matrizes de covariância.' },
        { step: '03 · MOTOR', title: 'Markowitz e Monte Carlo', desc: '7 algoritmos de alocação, fronteira eficiente, Value at Risk (VaR 95%) e auditoria Benford.' },
        { step: '04 · SAÍDA', title: 'Terminal Web e PDF', desc: 'Dashboard analítico interativo em Flask/Plotly e exportação de lâminas executivas.' }
      ],
      metrics: [
        { label: 'SHARPE CARTEIRA', val: '3.05 (+108% IBOV)', accent: true },
        { label: 'COBERTURA B3', val: '250+ Ativos' },
        { label: 'ALGORITMOS QUANT', val: '7 Modelos' }
      ],
      stack: ['Python 3', 'Pandas & NumPy', 'Scikit-Learn & SciPy', 'Flask', 'Plotly.js', 'API CVM / B3']
    },
    'emissor-de-nf': {
      code: 'SYS-02',
      category: 'RPA E AUTOMAÇÃO FISCAL EM LOTE',
      title: 'Sistema de Emissão de Nota',
      subtitle: 'Orquestrador de automação fiscal para emissão em lote de Notas Fiscais de Serviço no Conta Azul com autenticação criptográfica AWS Cognito SRP.',
      link: '/projetos/emissor-de-nf',
      problem: 'A emissão mensal de centenas de Notas Fiscais exigia dias de digitação manual repetitiva, sujeita a erros de preenchimento de impostos, quedas de sessão e atrasos no faturamento.',
      solution: 'Robô web com painel de controle próprio em Node.js e Playwright que lê planilhas de faturamento, renova tokens automaticamente via protocolo criptográfico SRP no AWS Cognito e emite centenas de notas em minutos com telemetria Server-Sent Events.',
      caption: 'PROTOCOLO CRIPTOGRÁFICO — AWS Cognito SRP & Worker Playwright (SSE)',
      visualHtml: `
        <div class="prod-thumb-preview-box" style="margin-top: 0; border: none; border-radius: 4px;">
          
            <span>fiscalflow.rpa.io/lotes · 350+ NFS-e</span>
          </div>
          <a href="/projetos/emissor-de-nf" style="display: block; position: relative; overflow: hidden; max-height: 220px;">
            <img src="/assets/imagens_projetos/emissor_nf/preview.png" alt="CONTA-AZUL-AUTO RPA Fiscal" style="width: 100%; height: 220px; object-fit: cover; object-position: top; display: block;" />
            
          </a>
        </div>
      `,
      pipeline: [
        { step: '01 · INGESTÃO', title: 'Parser Excel / CSV', desc: 'Validação estrutural de CNPJ/CPF, códigos de serviço municipais, alíquotas de ISS e retenções.' },
        { step: '02 · AUTENTICAÇÃO', title: 'AWS Cognito SRP', desc: 'Handshake criptográfico zero-knowledge para renovação silenciosa de tokens JWT sem queda de sessão.' },
        { step: '03 · EXECUÇÃO', title: 'Worker Playwright', desc: 'Preenchimento determinístico resiliente a latência municipal com retry exponencial por item.' },
        { step: '04 · AUDITORIA', title: 'Logs SSE e PDFs', desc: 'Streaming de progresso em tempo real e arquivamento organizado de XMLs/PDFs emitidos.' }
      ],
      metrics: [
        { label: 'ESCALA DE LOTE', val: '350+ Notas / Lote', accent: true },
        { label: 'TEMPO MÉDIO', val: '~25s / Nota' },
        { label: 'CONFIABILIDADE', val: 'Zero Erros' }
      ],
      stack: ['Node.js', 'Playwright', 'AWS Cognito SRP', 'Express', 'Server-Sent Events', 'SheetJS']
    },
    'relatorio-de-maquineta': {
      code: 'SYS-03',
      category: 'FINTECH, ADQUIRÊNCIA E CONCILIAÇÃO',
      title: 'Conciliador de Adquirência',
      subtitle: 'Auditoria automatizada de recebíveis, taxas MDR e fluxo de caixa de maquinetas integrada diretamente à API v5 do Pagar.me.',
      link: '/projetos/relatorio-de-maquineta',
      problem: 'Conferir vendas de cartão de crédito, débito e PIX em múltiplos terminais era um processo lento e impreciso, dificultando a auditoria das taxas MDR cobradas por bandeira e a previsão real de liquidação.',
      solution: 'Aplicação web em Python e Flask conectada à API REST do Pagar.me com paginação paralela multi-thread que reconstrói cada centavo de venda bruta, taxa de intermediação (MDR), antecipação e valor líquido em segundos.',
      caption: 'TELEMETRIA DE ADQUIRÊNCIA — Extração Multithread & Auditoria MDR',
      visualHtml: `
        <div class="prod-thumb-preview-box" style="margin-top: 0; border: none; border-radius: 4px;">
          
            <span>conciliapay.audit/pagarme · R$ 1.8M+</span>
          </div>
          <a href="/projetos/relatorio-de-maquineta" style="display: block; position: relative; overflow: hidden; max-height: 220px;">
            <img src="/assets/imagens_projetos/relatorio_maquineta/preview.png" alt="Conciliador Pagar.me" style="width: 100%; height: 220px; object-fit: cover; object-position: top; display: block;" />
            
          </a>
        </div>
      `,
      pipeline: [
        { step: '01 · INGESTÃO', title: 'API REST Pagar.me', desc: 'Coleta paginada concorrente de transações, payables e operações de liquidação financeira.' },
        { step: '02 · CONCILIAÇÃO', title: 'Auditoria MDR', desc: 'Cruzamento individual por bandeira, parcela e terminal físico para validação centavo a centavo.' },
        { step: '03 · SERVIDOR', title: 'Backend Flask', desc: 'Agregação por regime de caixa e competência com filtros dinâmicos de janela temporal.' },
        { step: '04 · EXPORTAÇÃO', title: 'Painel e Excel', desc: 'Gráficos executivos de mix de pagamento e relatórios contábeis prontos para fechamento.' }
      ],
      metrics: [
        { label: 'VOLUME AUDITADO', val: 'R$ 1.8M+ Conciliados', accent: true },
        { label: 'AUDITORIA', val: 'Taxas MDR Exatas' },
        { label: 'COBERTURA', val: '400+ Dias' }
      ],
      stack: ['Python 3', 'Flask', 'Pagar.me REST API', 'Threading Concorrente', 'OpenPyXL', 'Chart.js']
    },
    'relatorio-financeiro': {
      code: 'SYS-04',
      category: 'AUTOMAÇÃO CONTÁBIL E BUSINESS INTELLIGENCE',
      title: 'Relatório Gerencial e Estratégico',
      subtitle: 'Motor em Python que transforma razão contábil bruto em livros executivos de DRE auditada e lâminas PDF para diretoria em menos de 1 minuto.',
      link: '/projetos/relatorio-financeiro',
      problem: 'O fechamento contábil mensal exigia dias de consolidação manual de planilhas exportadas do ERP, gerando risco de fórmulas quebradas, divergências entre visões de caixa e competência e atraso na entrega para os sócios.',
      solution: 'Pipeline determinístico em Python (Pandas, OpenPyXL e XlsxWriter) que higieniza a base bruta, aplica o plano de contas gerencial, gera planilhas de DRE com fórmulas nativas auditáveis e compila o book executivo em PDF.',
      caption: 'DEMONSTRAÇÃO GERENCIAL — DRE Auditada com Análise Vertical e EBITDA',
      visualHtml: `
        <div class="prod-thumb-preview-box" style="margin-top: 0; border: none; border-radius: 4px;">
          
            <span>vertice.finops.internal/dre · Fechamento < 1 min</span>
          </div>
          <a href="/projetos/relatorio-financeiro" style="display: block; position: relative; overflow: hidden; max-height: 220px;">
            <img src="/assets/imagens_projetos/relatorio_financeiro/preview.png" alt="Relatório Financeiro DRE" style="width: 100%; height: 220px; object-fit: cover; object-position: top; display: block;" />
            
          </a>
        </div>
      `,
      pipeline: [
        { step: '01 · INGESTÃO', title: 'Extração ERP Bruta', desc: 'Leitura automatizada de razão contábil, extratos bancários e centros de custo.' },
        { step: '02 · SANEAMENTO', title: 'De-Para Contábil', desc: 'Padronização de plano de contas, remoção de duplicidades e validação de saldo inicial/final.' },
        { step: '03 · MOTOR DRE', title: 'Análise V% / H%', desc: 'Cálculo de Receita Líquida, Margem de Contribuição, EBITDA e variações mensais.' },
        { step: '04 · ENTREGA', title: 'Book XLSX & PDF', desc: 'Geração de planilha executiva formatada e relatório PDF de alta resolução para reunião C-Level.' }
      ],
      metrics: [
        { label: 'FECHAMENTO', val: '< 1 Minuto', accent: true },
        { label: 'INTEGRIDADE', val: 'DRE 100% Auditada' },
        { label: 'FORMATO', val: 'XLSX & PDF C-Level' }
      ],
      stack: ['Python 3', 'Pandas', 'XlsxWriter', 'OpenPyXL', 'Automação Contábil', 'ReportLab / PDF']
    },
    'sistema-operacional': {
      code: 'SYS-05',
      category: 'GOVERNANÇA OPERACIONAL E ENGENHARIA DE BI',
      title: 'Sistema de Governança e Operacional',
      subtitle: 'Arquitetura orientada a eventos com Webhooks REST, Google Apps Script e modelagem Star Schema em Power BI para controle de SLA em tempo real.',
      link: '/projetos/sistema-operacional',
      problem: 'Quadros operacionais no Trello cresciam sem governança de prazos, sem histórico auditável de mudanças de etapa e sem visibilidade executiva sobre gargalos de produtividade da equipe.',
      solution: 'Ecossistema integrado em que cada ação no Trello dispara Webhooks em tempo real para um motor serverless no Google Apps Script, que valida regras de negócio, grava logs imutáveis e alimenta dashboards analíticos no Power BI via DAX.',
      caption: 'BARRAMENTO EVENT-DRIVEN — Webhooks REST, Apps Script & Power BI DAX',
      visualHtml: `
        <div class="prod-thumb-preview-box" style="margin-top: 0; border: none; border-radius: 4px;">
          <a href="/projetos/sistema-operacional" style="display: block; position: relative; overflow: hidden; max-height: 220px;">
            <img src="/assets/imagens_projetos/sistema_operacional/preview.png" alt="Sistema Operacional de Governança" style="width: 100%; height: 220px; object-fit: cover; object-position: top; display: block;" />
            
          </a>
        </div>
      `,
      pipeline: [
        { step: '01 · EVENTOS', title: 'Trello Webhooks', desc: 'Captura instantânea (latência < 1s) de movimentações de cards, responsáveis e checklists.' },
        { step: '02 · MOTOR', title: 'Google Apps Script', desc: 'Validação de bloqueios de etapa, cálculo automático de SLA útil e gravação de log de auditoria.' },
        { step: '03 · MODELAGEM', title: 'Star Schema ETL', desc: 'Estruturação de tabelas Fato de Eventos e Dimensões (Equipe, SLA, Calendário) via Power Query.' },
        { step: '04 · ANALYTICS', title: 'Power BI e DAX', desc: 'Painéis de Lead Time, Cycle Time, aderência a prazos (99.8%) e alertas automáticos.' }
      ],
      metrics: [
        { label: 'LATÊNCIA', val: '< 1s Realtime', accent: true },
        { label: 'CONFORMIDADE SLA', val: '99.8% no Prazo' },
        { label: 'RASTREABILIDADE', val: '1.300+ Demandas' }
      ],
      stack: ['Google Apps Script', 'Trello REST API', 'Webhooks', 'Power BI', 'DAX & Power Query', 'JavaScript']
    }
  };

  const tabBtns = inspector.querySelectorAll('.arch-tab-btn');
  const inspectCardBtns = document.querySelectorAll('.inspect-card-btn');
  const projectCards = document.querySelectorAll('[data-project-card]');

  const codeEl = document.getElementById('inspector-code');
  const categoryEl = document.getElementById('inspector-category');
  const titleEl = document.getElementById('inspector-title');
  const subtitleEl = document.getElementById('inspector-subtitle');
  const linkEl = document.getElementById('inspector-link');
  const problemEl = document.getElementById('inspector-problem');
  const solutionEl = document.getElementById('inspector-solution');
  const visualStageEl = document.getElementById('inspector-visual-stage');
  const captionEl = document.getElementById('inspector-caption');
  const pipelineEl = document.getElementById('inspector-pipeline');
  const metricsEl = document.getElementById('inspector-metrics');
  const stackEl = document.getElementById('inspector-stack');

  function selectSystem(projectId, scrollToConsole = false) {
    const sys = systems[projectId];
    if (!sys) return;

    tabBtns.forEach(btn => {
      const isActive = btn.getAttribute('data-project-id') === projectId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    projectCards.forEach(card => {
      card.classList.toggle('is-inspected', card.getAttribute('data-project-card') === projectId);
    });

    if (codeEl) codeEl.textContent = sys.code;
    if (categoryEl) categoryEl.textContent = sys.category;
    if (titleEl) titleEl.textContent = sys.title;
    if (subtitleEl) subtitleEl.textContent = sys.subtitle;
    if (linkEl) linkEl.setAttribute('href', sys.link);
    if (problemEl) problemEl.textContent = sys.problem;
    if (solutionEl) solutionEl.textContent = sys.solution;
    if (visualStageEl && sys.visualHtml) {
      visualStageEl.innerHTML = sys.visualHtml;
    }
    if (captionEl) captionEl.textContent = sys.caption;

    if (pipelineEl) {
      pipelineEl.innerHTML = sys.pipeline.map(stage => `
        <div class="arch-stage-card">
          <span class="arch-stage-step">${stage.step}</span>
          <strong class="arch-stage-title">${stage.title}</strong>
          <span class="arch-stage-desc">${stage.desc}</span>
        </div>
      `).join('');
    }

    if (metricsEl) {
      metricsEl.innerHTML = sys.metrics.map(m => `
        <div class="metric-cell">
          <span class="label">${m.label}</span>
          <span class="val"${m.accent ? ' style="color: var(--color-emerald);"' : ''}>${m.val}</span>
        </div>
      `).join('');
    }

    if (stackEl) {
      stackEl.innerHTML = sys.stack.map(item => `<span class="arch-stack-pill">${item}</span>`).join('');
    }

    if (scrollToConsole) {
      inspector.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      selectSystem(btn.getAttribute('data-project-id'), false);
    });
  });

  inspectCardBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      selectSystem(btn.getAttribute('data-inspect-target'), true);
    });
  });

  selectSystem('umbrax', false);
}

/* ==========================================================================
   4. VISUALIZADOR COM PAGINAÇÃO DE TELAS NOS ESTUDOS DE CASO (PÁGINA 3)
   ========================================================================== */

function initGalleryPagination() {
  const slides = document.querySelectorAll('.gallery-slide');
  const prevBtn = document.getElementById('gallery-prev-btn');
  const nextBtn = document.getElementById('gallery-next-btn');
  const dots = document.querySelectorAll('.gallery-dot');
  const labelEl = document.getElementById('screen-label-text');

  if (slides.length === 0) return;

  let currentSlide = 1;

  function showSlide(index) {
    currentSlide = index;
    slides.forEach((s, idx) => {
      s.style.display = (idx + 1 === index) ? 'block' : 'none';
    });
    dots.forEach((d, idx) => {
      d.classList.toggle('active', idx + 1 === index);
    });

    const activeSlide = slides[index - 1];
    if (labelEl && activeSlide) {
      const customLabel = activeSlide.getAttribute('data-label');
      if (customLabel) {
        labelEl.textContent = customLabel;
      } else {
        labelEl.textContent = `Tela ${index}`;
      }
    }
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      const prev = currentSlide > 1 ? currentSlide - 1 : slides.length;
      showSlide(prev);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const next = currentSlide < slides.length ? currentSlide + 1 : 1;
      showSlide(next);
    });
  }

  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      const target = parseInt(dot.getAttribute('data-slide-target'), 10);
      if (target) showSlide(target);
    });
  });

  // Mostra o slide inicial com seu label correto
  showSlide(1);
}

/* ==========================================================================
   5. TOOLTIPS TÁTEIS EM DISPOSITIVOS MÓVEIS (PÁGINA 4)
   Abre balão explicativo em modal/gaveta inferior compacto fechável ao tocar fora
   ========================================================================== */

function initMobileTooltips() {
  const sheet = document.getElementById('mobile-sheet');
  const sheetTitle = document.getElementById('sheet-title');
  const sheetContent = document.getElementById('sheet-content');
  const closeBtn = document.getElementById('sheet-close-btn');

  if (!sheet) return;

  const tooltipDefinitions = {
    'sharpe': {
      title: 'ÍNDICE DE SHARPE',
      desc: 'Razão entre retorno excedente da carteira e sua volatilidade: (Rp - Rf) / σp. Avalia a eficiência do retorno gerado acima do CDI.'
    },
    'cvm': {
      title: 'COMISSÃO DE VALORES MOBILIÁRIOS (CVM)',
      desc: 'Autarquia federal que disponibiliza balanços históricos e demonstrações oficiais de todas as companhias abertas da B3.'
    },
    'rpa': {
      title: 'AUTOMAÇÃO ROBÓTICA DE PROCESSOS (RPA)',
      desc: 'Rotinas autônomas que executam tarefas manuais repetitivas com alta tolerância a falhas, persistência de sessão e precisão fiscal.'
    },
    'srp': {
      title: 'AWS COGNITO SRP (SECURE REMOTE PASSWORD)',
      desc: 'Protocolo de autenticação criptográfica de conhecimento zero (zero-knowledge) sem envio da senha em texto claro pela rede.'
    },
    'mdr': {
      title: 'MDR (MERCHANT DISCOUNT RATE)',
      desc: 'Taxa percentual descontada pelas credenciadoras e gateways de adquirência sobre cada transação de débito e crédito.'
    },
    'dax': {
      title: 'DAX (DATA ANALYSIS EXPRESSIONS)',
      desc: 'Linguagem de cálculo vetorial para modelagem dimensional tabular no Power BI.'
    },
    'atuarial': {
      title: 'CAPITAL BASE ATUARIAL',
      desc: 'Reserva mínima requerida para cobertura de solvência sob choques adversos de mercado.'
    }
  };

  document.querySelectorAll('.tech-term').forEach(term => {
    term.addEventListener('click', (e) => {
      if (window.innerWidth <= 768) {
        e.preventDefault();
        const key = term.getAttribute('data-term');
        const info = tooltipDefinitions[key] || {
          title: term.textContent.toUpperCase(),
          desc: term.querySelector('.tech-tooltip')?.textContent || 'Conceito técnico institucional.'
        };

        if (sheetTitle) sheetTitle.textContent = info.title;
        if (sheetContent) sheetContent.textContent = info.desc;
        sheet.classList.add('active');
      }
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      sheet.classList.remove('active');
    });
  }

  document.addEventListener('click', (e) => {
    if (sheet.classList.contains('active') && !sheet.contains(e.target) && !e.target.closest('.tech-term')) {
      sheet.classList.remove('active');
    }
  });
}

/* ==========================================================================
   6. FORMULÁRIO DE CONTATO DIRETO - DISPARO REAL PARA CARLOS ALBERTO
   Destinatário: carlos.alberto201437@gmail.com
   ========================================================================== */

function initContactForm() {
  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('form-feedback');
  if (!form) return;

  const nameInput = document.getElementById('contact-name');
  const emailInput = document.getElementById('contact-email');
  const subjectInput = document.getElementById('contact-subject');
  const msgInput = document.getElementById('contact-msg');
  const btn = document.getElementById('contact-submit-btn') || form.querySelector('button[type="submit"]');

  // Checagem de retorno caso tenha sido enviado pelo fallback nativo
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('enviado') === 'sucesso' && feedback) {
    feedback.style.display = 'block';
    feedback.textContent = 'Mensagem enviada com sucesso! Retornarei o mais breve possível.';
    feedback.style.color = '#10B981';
  }

  // Pré-preenchimento automático para solicitações de Validação de Código
  const projeto = urlParams.get('projeto');
  const tipo = urlParams.get('tipo');

  if (projeto || tipo === 'validacao') {
    const templates = {
      'umbrax': {
        subject: 'Validação Técnica de Código — Dashboard do Mercado Financeiro (B3 / CVM)',
        msg: 'Olá Carlos,\n\nGostaria de solicitar uma sessão técnica de validação de código e arquitetura do projeto U.M.B.R.A.X. (Análise Quantitativa e Otimização B3).\n\nNossos principais pontos de interesse para avaliação:\n• Ingestão e tratamento dos demonstrativos contábeis oficiais da CVM (DFP/FCA)\n• Lógica de auditoria e cálculo automatizado dos múltiplos fundamentalistas\n• Modelagem matemática e algoritmo de otimização pela Teoria de Markowitz\n• Práticas de código limpo, testes e estabilidade em produção\n\nFico no aguardo do seu retorno para alinharmos um horário para a sessão técnica.\n\nAtenciosamente,'
      },
      'emissor-de-nf': {
        subject: 'Validação Técnica de Código — Sistema de Emissão de Nota (NFS-e / RPA)',
        msg: 'Olá Carlos,\n\nGostaria de solicitar uma sessão técnica de validação de código e arquitetura do projeto CONTA-AZUL-AUTO (Emissor Inteligente de NFS-e e RPA).\n\nNossos principais pontos de interesse para avaliação:\n• Automação robótica com Playwright e persistência de sessão de usuário\n• Engenharia reversa e implementação do protocolo AWS Cognito SRP\n• Resiliência da esteira operacional em BPO financeiro e barreira anti-erro fiscal\n• Boas práticas de segurança cibernética e manipulação segura de credenciais\n\nFico no aguardo do seu retorno para alinharmos um horário para a sessão técnica.\n\nAtenciosamente,'
      },
      'relatorio-de-maquineta': {
        subject: 'Validação Técnica de Código — Conciliador e Analytics Pagar.me',
        msg: 'Olá Carlos,\n\nGostaria de solicitar uma sessão técnica de validação de código do projeto Conciliador e Analytics Pagar.me.\n\nNossos principais pontos de interesse para avaliação:\n• Arquitetura assíncrona multi-thread em Python/Flask para alto volume de dados\n• Algoritmos de auditoria de taxas MDR e conciliação de recebíveis e antecipações\n• Tratamento defensivo de dados de gateway e geração de relatórios analíticos\n• Estrutura de endpoints REST e integração com planilhas financeiras\n\nFico no aguardo do seu retorno para alinharmos um horário para a sessão técnica.\n\nAtenciosamente,'
      },
      'relatorio-financeiro': {
        subject: 'Validação Técnica de Código — Pipeline Financeiro e DRE Gerencial',
        msg: 'Olá Carlos,\n\nGostaria de solicitar uma sessão técnica de validação do projeto Pipeline Financeiro, DRE Gerencial e VBA.\n\nNossos principais pontos de interesse para avaliação:\n• Pipeline automatizado em Python utilizando XlsxWriter e OpenPyXL\n• Rotinas analíticas em VBA e acionamento silencioso via Windows Script Host\n• Estruturação dinâmica de DRE gerencial, margem EBITDA e balanços C-Level\n• Garantia de integridade matemática e ausência de erros de fórmulas\n\nFico no aguardo do seu retorno para alinharmos um horário para a sessão técnica.\n\nAtenciosamente,'
      },
      'sistema-operacional': {
        subject: 'Validação Técnica de Código — Sistema Operacional e Webhooks',
        msg: 'Olá Carlos,\n\nGostaria de solicitar uma sessão técnica de validação do projeto Sistema Operacional e Webhooks.\n\nNossos principais pontos de interesse para avaliação:\n• Arquitetura orientada a eventos e consumo de Webhooks em tempo real\n• Modelagem analítica avançada em DAX e dashboards executivos no Power BI\n• Auditoria de SLA corporativo e sincronização serverless\n• Métricas de governança e monitoramento de fluxo de trabalho\n\nFico no aguardo do seu retorno para alinharmos um horário para a sessão técnica.\n\nAtenciosamente,'
      }
    };

    const config = templates[projeto] || {
      subject: 'Validação Técnica de Código e Análise de Arquitetura',
      msg: 'Olá Carlos,\n\nGostaria de solicitar uma sessão técnica de validação de código e análise da arquitetura dos seus projetos de engenharia e modelagem financeira.\n\nNossos principais pontos de interesse são a validação de regras de negócio, qualidade do código e sinergias técnicas com nossos desafios.\n\nFico no aguardo do seu retorno para alinharmos um horário para a reunião técnica.\n\nAtenciosamente,'
    };

    if (subjectInput && !subjectInput.value) {
      subjectInput.value = config.subject;
    }

    if (msgInput && !msgInput.value) {
      msgInput.value = config.msg;
      msgInput.style.minHeight = '90px';
    }

    if (nameInput) {
      setTimeout(() => nameInput.focus(), 150);
    }
  }



  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const subject = subjectInput ? subjectInput.value.trim() : '';
    const message = msgInput ? msgInput.value.trim() : '';

    if (!name || !email || !subject || !message) {
      if (feedback) {
        feedback.style.display = 'block';
        feedback.textContent = 'Por favor, preencha todos os campos obrigatórios (*).';
        feedback.style.color = '#F59E0B';
      }
      return;
    }

    // Disparo da onda de água fluida apenas quando todos os campos estiverem preenchidos e válidos
    if (typeof window.triggerWaterWave === 'function') {
      window.triggerWaterWave();
    } else if (typeof window.triggerDataBurst === 'function') {
      window.triggerDataBurst();
    }

    if (btn) {
      btn.disabled = true;
      btn.style.opacity = '0.7';
      btn.style.cursor = 'wait';
    }

    if (feedback) {
      feedback.style.display = 'block';
      feedback.textContent = 'Enviando sua mensagem...';
      feedback.style.color = '#38BDF8';
    }

    try {
      const response = await fetch('https://formsubmit.co/ajax/carlos.alberto201437@gmail.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: name,
          email: email,
          _subject: `[Portfólio] ${subject}`,
          message: message,
          _template: 'table',
          _captcha: 'false'
        })
      });

      const result = await response.json();

      if (result.success === 'true' || result.success === true) {
        form.reset();
        if (feedback) {
          feedback.textContent = 'Mensagem enviada com sucesso! Retornarei o mais breve possível.';
          feedback.style.color = '#10B981';
        }
      } else if (result.message && result.message.includes('Activation')) {
        form.reset();
        if (feedback) {
          feedback.textContent = 'Formulário configurado! Um e-mail de ativação foi enviado para carlos.alberto201437@gmail.com. Clique no link recebido para liberar os próximos envios.';
          feedback.style.color = '#38BDF8';
        }
      } else {
        throw new Error(result.message || 'Erro no envio');
      }
    } catch (err) {
      console.warn('Tentando envio nativo via POST:', err);
      form.submit();
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
      }
    }
  });
}

/* ==========================================================================
   7. FLUXO DE DADOS NA MALHA TÉCNICA (/contato) - DATA STREAMS RETILÍNEOS
   Feixes retos sincronizados com a malha geométrica de 36px, emissão de pingo
   líquido ao dissipar e onda radial de choque/distorção ao enviar o formulário.
   ========================================================================== */

function initContactDataStreams() {
  const canvas = document.getElementById('contact-data-canvas');
  if (!canvas) return;

  const shockCanvas = document.getElementById('contact-shockwave-canvas');
  const shockCtx = shockCanvas ? shockCanvas.getContext('2d') : null;
  const blurOverlay = document.getElementById('contact-wave-blur-overlay');

  const ctx = canvas.getContext('2d');
  const GRID_SIZE = 36;
  let width = 0;
  let height = 0;
  let dpr = 1;

  let packets = [];
  let pings = [];
  let activeWaterWave = null;
  let nextAutonomousSpawn = 0;
  let lastTime = performance.now();
  let animId = null;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (shockCanvas && shockCtx) {
      shockCanvas.width = Math.round(width * dpr);
      shockCanvas.height = Math.round(height * dpr);
      shockCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();

  // Função para criar um pacote perfeitamente ancorado em linha reta no grid de 36px,
  // que aparece FORA DA TELA ou ATRÁS DO FORMULÁRIO, percorre e dissipa DENTRO DA TELA.
  function createPacket(options = {}) {
    // Margens de segurança onde a dissipação DEVE ocorrer (estritamente dentro da tela visível)
    const SAFE_X = Math.max(GRID_SIZE * 2, Math.min(108, Math.floor(width * 0.08)));
    const SAFE_TOP = Math.max(GRID_SIZE * 2.5, 96); // Evita o header superior
    const SAFE_BOTTOM = Math.max(GRID_SIZE * 2, 80);

    const minCol = Math.ceil(SAFE_X / GRID_SIZE);
    const maxCol = Math.max(minCol + 4, Math.floor((width - SAFE_X) / GRID_SIZE));
    const minRow = Math.ceil(SAFE_TOP / GRID_SIZE);
    const maxRow = Math.max(minRow + 4, Math.floor((height - SAFE_BOTTOM) / GRID_SIZE));

    const formCard = document.querySelector('.contact-form-card');
    const formRect = formCard ? formCard.getBoundingClientRect() : null;
    const canSpawnBehindForm = formRect && formRect.width > 120 && formRect.height > 120;

    // Decide se nasce atrás do formulário ou fora da tela
    let spawnOrigin = options.origin;
    if (!spawnOrigin) {
      spawnOrigin = (canSpawnBehindForm && Math.random() < 0.5) ? 'form' : 'offscreen';
    }

    let startX, startY, dirObj, targetDist, destX, destY;
    const length = options.length || (54 + Math.random() * 18);

    if (spawnOrigin === 'form' && canSpawnBehindForm) {
      // =========================================================================
      // 1. NASCE ATRÁS DO FORMULÁRIO E EMERGE PARA DISSIPAR DENTRO DA TELA VISÍVEL
      // =========================================================================
      const formMinCol = Math.ceil(formRect.left / GRID_SIZE);
      const formMaxCol = Math.floor(formRect.right / GRID_SIZE);
      const formMinRow = Math.ceil(formRect.top / GRID_SIZE);
      const formMaxRow = Math.floor(formRect.bottom / GRID_SIZE);

      const isHorizontal = options.axis ? options.axis === 'h' : Math.random() > 0.35;

      if (isHorizontal) {
        // Linha horizontal passando atrás do formulário
        const row = Math.max(minRow, Math.min(maxRow, Math.floor(formMinRow + Math.random() * Math.max(1, formMaxRow - formMinRow + 1))));
        startY = row * GRID_SIZE;

        // Ponto de partida dentro das coordenadas do formulário (atrás do card)
        const col = Math.max(formMinCol, Math.min(formMaxCol, Math.floor(formMinCol + Math.random() * Math.max(1, formMaxCol - formMinCol))));
        startX = col * GRID_SIZE;

        // Emerge predominantemente para a esquerda (em direção ao hero aberto)
        const spaceLeft = formRect.left - SAFE_X;
        const spaceRight = (width - SAFE_X) - formRect.right;
        const goLeft = spaceLeft > 160 || (spaceLeft > spaceRight);

        dirObj = goLeft ? { vx: -1, vy: 0 } : { vx: 1, vy: 0 };

        if (dirObj.vx < 0) {
          // Destino estritamente dentro da tela visível à esquerda do formulário
          const maxDestCol = Math.max(minCol, Math.floor((formRect.left - 36) / GRID_SIZE));
          const destCol = minCol + Math.floor(Math.random() * Math.max(1, maxDestCol - minCol + 1));
          destX = destCol * GRID_SIZE;
          targetDist = startX - destX;
        } else {
          // Destino estritamente dentro da tela visível à direita do formulário
          const minDestCol = Math.min(maxCol, Math.ceil((formRect.right + 36) / GRID_SIZE));
          const destCol = minDestCol + Math.floor(Math.random() * Math.max(1, maxCol - minDestCol + 1));
          destX = destCol * GRID_SIZE;
          targetDist = destX - startX;
        }
        destY = startY;
      } else {
        // Linha vertical passando atrás do formulário
        const col = Math.max(minCol, Math.min(maxCol, Math.floor(formMinCol + Math.random() * Math.max(1, formMaxCol - formMinCol + 1))));
        startX = col * GRID_SIZE;

        const row = Math.max(formMinRow, Math.min(formMaxRow, Math.floor(formMinRow + Math.random() * Math.max(1, formMaxRow - formMinRow))));
        startY = row * GRID_SIZE;

        // Emerge para cima ou para baixo para dissipar fora do card mas dentro da tela
        const goUp = (startY - SAFE_TOP) > (height - SAFE_BOTTOM - startY);
        dirObj = goUp ? { vx: 0, vy: -1 } : { vx: 0, vy: 1 };

        if (dirObj.vy < 0) {
          const maxDestRow = Math.max(minRow, Math.floor((formRect.top - 36) / GRID_SIZE));
          const destRow = minRow + Math.floor(Math.random() * Math.max(1, maxDestRow - minRow + 1));
          destY = destRow * GRID_SIZE;
          targetDist = startY - destY;
        } else {
          const minDestRow = Math.min(maxRow, Math.ceil((formRect.bottom + 36) / GRID_SIZE));
          const destRow = minDestRow + Math.floor(Math.random() * Math.max(1, maxRow - minDestRow + 1));
          destY = destRow * GRID_SIZE;
          targetDist = destY - startY;
        }
        destX = startX;
      }
    } else {
      // =========================================================================
      // 2. NASCE FORA DA TELA E PERCORRE PARA DISSIPAR DENTRO DA TELA VISÍVEL
      // =========================================================================
      const side = options.side || (['left', 'right', 'top', 'bottom'][Math.floor(Math.random() * 4)]);

      if (side === 'left') {
        // Nasce fora da tela à esquerda
        startX = - (length + 12);
        const row = Math.max(minRow, Math.min(maxRow, minRow + Math.floor(Math.random() * (maxRow - minRow + 1))));
        startY = row * GRID_SIZE;
        dirObj = { vx: 1, vy: 0 };

        // Destino DENTRO da tela visível
        const destCol = minCol + 2 + Math.floor(Math.random() * Math.max(1, maxCol - minCol - 2));
        destX = destCol * GRID_SIZE;
        destY = startY;
        targetDist = destX - startX;
      } else if (side === 'right') {
        // Nasce fora da tela à direita
        startX = width + (length + 12);
        const row = Math.max(minRow, Math.min(maxRow, minRow + Math.floor(Math.random() * (maxRow - minRow + 1))));
        startY = row * GRID_SIZE;
        dirObj = { vx: -1, vy: 0 };

        // Destino DENTRO da tela visível
        const destCol = minCol + Math.floor(Math.random() * Math.max(1, maxCol - minCol - 2));
        destX = destCol * GRID_SIZE;
        destY = startY;
        targetDist = startX - destX;
      } else if (side === 'top') {
        // Nasce fora da tela no topo
        startY = - (length + 12);
        const col = Math.max(minCol, Math.min(maxCol, minCol + Math.floor(Math.random() * (maxCol - minCol + 1))));
        startX = col * GRID_SIZE;
        dirObj = { vx: 0, vy: 1 };

        // Destino DENTRO da tela visível (abaixo do header)
        const destRow = minRow + 2 + Math.floor(Math.random() * Math.max(1, maxRow - minRow - 2));
        destY = destRow * GRID_SIZE;
        destX = startX;
        targetDist = destY - startY;
      } else {
        // Nasce fora da tela na base
        startY = height + (length + 12);
        const col = Math.max(minCol, Math.min(maxCol, minCol + Math.floor(Math.random() * (maxCol - minCol + 1))));
        startX = col * GRID_SIZE;
        dirObj = { vx: 0, vy: -1 };

        // Destino DENTRO da tela visível
        const destRow = minRow + Math.floor(Math.random() * Math.max(1, maxRow - minRow - 2));
        destY = destRow * GRID_SIZE;
        destX = startX;
        targetDist = startY - destY;
      }
    }

    return {
      startX,
      startY,
      destX,
      destY,
      dir: dirObj,
      speed: options.speed || (95 + Math.random() * 25),
      length,
      currentLength: length,
      headDist: 0,
      targetDist: Math.max(GRID_SIZE * 3, targetDist),
      state: 'traveling',
      color: options.color || '#38BDF8',
      headColor: options.headColor || '#FFFFFF',
      maxAlpha: options.maxAlpha || (0.85 + Math.random() * 0.14)
    };
  }

  // Elementos fora do formulário que flutuam na passagem da onda gravitacional
  const undulateElements = [
    document.querySelector('.page-tag'),
    document.querySelector('.contact-hero-title'),
    document.querySelector('.contact-hero-desc'),
    document.querySelector('.contact-linkedin-btn'),
    document.querySelector('.site-header-narrow .header-inner')
  ].filter(Boolean);

  // Pingo de água límpida ao dissipar feixes na malha (mais lento e suave)
  function createPing(x, y, color = '#38BDF8', maxRadius = 110, duration = 4.2) {
    const safeRadius = typeof maxRadius === 'number' ? maxRadius : 110;
    const safeDuration = typeof duration === 'number' ? duration : 4.2;
    const safeColor = typeof color === 'string' ? color : '#38BDF8';

    pings.push({
      x,
      y,
      maxRadius: safeRadius,
      duration: safeDuration,
      elapsed: 0,
      color: safeColor,
      coreColor: '#FFFFFF',
      rings: [
        { delay: 0.0,  maxR: safeRadius * 0.72, maxAlpha: 0.80, width: 1.4 },
        { delay: 0.55, maxR: safeRadius * 0.52, maxAlpha: 0.55, width: 1.1 },
        { delay: 1.15, maxR: safeRadius * 0.35, maxAlpha: 0.35, width: 0.8 }
      ]
    });
  }

  // Grande Onda d'Água Líquida (Apenas no envio válido do formulário)
  function startWaterWave() {
    const submitBtn = document.getElementById('contact-submit-btn') || document.querySelector('.contact-submit-btn');
    let originX = width * 0.75;
    let originY = height * 0.65;

    if (submitBtn) {
      const btnRect = submitBtn.getBoundingClientRect();
      originX = btnRect.left + btnRect.width / 2;
      originY = btnRect.top + btnRect.height / 2;
    }

    // Raio máximo até a extremidade mais distante da tela
    const maxRadius = Math.hypot(
      Math.max(originX, width - originX),
      Math.max(originY, height - originY)
    ) + 180;

    activeWaterWave = {
      x: originX,
      y: originY,
      maxRadius,
      duration: 6.8, // Propagação mais lenta cobrindo toda a tela suavemente
      elapsed: 0
    };

    if (blurOverlay) {
      blurOverlay.style.display = 'block';
      blurOverlay.style.opacity = '1';
    }
  }

  // Desativado: nenhum feixe ou pingo emitido ao clicar nos campos
  window.triggerInputPulse = () => {};

  // Disparo da onda d'água ao enviar formulário
  window.triggerWaterWave = () => {
    startWaterWave();
  };
  window.triggerDataBurst = () => {
    startWaterWave();
  };

  // Inicialização suave dos primeiros feixes
  setTimeout(() => {
    packets.push(createPacket({ speed: 92 }));
  }, 350);

  nextAutonomousSpawn = performance.now() + 1800;

  // Prepara as palavras da descrição para participarem da micro-ondulação
  const descEl = document.querySelector('.contact-hero-desc');
  if (descEl && !descEl.getAttribute('data-wave-ready')) {
    descEl.setAttribute('data-wave-ready', 'true');
    const rawText = descEl.textContent.trim();
    const words = rawText.split(/\s+/);
    descEl.innerHTML = words.map(w => `<span class="wave-word">${w}</span>`).join(' ');
  }

  // Coleta os caracteres e palavras para micro-ondulação sincronizada com a crista da onda
  let waveElements = [];
  function updateWaveElementsCache() {
    const items = document.querySelectorAll('.page-tag .wave-char, .contact-hero-title .wave-char, .contact-hero-desc .wave-word, .contact-social-btn');
    waveElements = Array.from(items).map(el => {
      const rect = el.getBoundingClientRect();
      return {
        el,
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        isChar: el.classList.contains('wave-char'),
        isHighlight: el.closest('.title-highlight') !== null,
        active: false
      };
    });
  }

  // Atualiza cache inicial e em redimensionamentos
  setTimeout(updateWaveElementsCache, 100);
  window.addEventListener('resize', updateWaveElementsCache, { passive: true });

  // Loop de Animação com Delta Time (60/120fps fluido e locked)
  function animate(currentTime) {
    animId = requestAnimationFrame(animate);

    const elapsed = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    const dt = Math.min(Math.max(elapsed, 0.001), 0.05);

    ctx.clearRect(0, 0, width, height);
    if (shockCtx) {
      shockCtx.clearRect(0, 0, width, height);
    }

    // =========================================================================
    // DIRETOR DINÂMICO E CALMO DE FEIXES (INTERVALOS E QUANTIDADES ALEATÓRIAS)
    // =========================================================================
    // Se a tela estiver sem nenhum feixe ativo, reajusta para que o próximo apareça logo (400ms a 800ms)
    // eliminando totalmente períodos mortos ou vazios na tela
    if (packets.length === 0 && nextAutonomousSpawn > currentTime + 800) {
      nextAutonomousSpawn = currentTime + 400 + Math.random() * 400;
    }

    // Quantidade aleatória controlada (oscila entre 2 e 3 feixes para manter o visual limpo e calmo)
    const currentMaxPackets = Math.random() < 0.35 ? 2 : 3;

    if (currentTime > nextAutonomousSpawn && packets.length < currentMaxPackets) {
      packets.push(createPacket());

      // Intervalo variável aleatório:
      // se já há 2 ou mais feixes ativos, dá uma pausa maior e tranquila (2.2s a 3.8s)
      // se há 1 feixe, agenda o próximo de forma ritmada e orgânica (1.3s a 2.4s)
      const baseInterval = packets.length >= 2 ? (2200 + Math.random() * 1600) : (1300 + Math.random() * 1100);
      nextAutonomousSpawn = currentTime + baseInterval;
    }

    const activeRings = [];

    // =========================================================================
    // 1. ONDA D'ÁGUA LÍQUIDA COM EFEITO DE VIDRO EMBAÇADO (FROSTED GLASS)
    // =========================================================================
    if (activeWaterWave) {
      const ww = activeWaterWave;
      ww.elapsed += dt;
      const prog = ww.elapsed / ww.duration;

      if (prog >= 1.0) {
        activeWaterWave = null;
        if (blurOverlay) {
          blurOverlay.style.display = 'none';
          blurOverlay.style.opacity = '0';
          blurOverlay.style.webkitMaskImage = '';
          blurOverlay.style.maskImage = '';
        }
      } else {
        // Expansão suave e majestosa cobrindo a tela
        const ease = 1 - Math.pow(1 - prog, 2.0);
        const leadRadius = ww.maxRadius * ease;

        // Espaçamento equilibrado entre as duas linhas (bordas)
        const spacing = 75 + prog * 18; // Distância ajustada entre a borda externa e interna
        const rOuter = leadRadius;
        const rInner = Math.max(0, leadRadius - spacing);

        // Decaimento suave de opacidade
        const globalAlpha = Math.pow(1 - prog, 1.2) * (1 / (1 + leadRadius * 0.0006));

        // --- EFEITO DE VIDRO EMBAÇADO ESTRITAMENTE ENTRE AS DUAS LINHAS ---
        if (blurOverlay) {
          const feather = 3;
          let maskStr;
          if (rInner <= 2) {
            maskStr = `radial-gradient(circle at ${Math.round(ww.x)}px ${Math.round(ww.y)}px, black 0px, black ${Math.round(rOuter)}px, transparent ${Math.round(rOuter + feather)}px)`;
          } else {
            maskStr = `radial-gradient(circle at ${Math.round(ww.x)}px ${Math.round(ww.y)}px, transparent ${Math.max(0, Math.round(rInner - feather))}px, black ${Math.round(rInner)}px, black ${Math.round(rOuter)}px, transparent ${Math.round(rOuter + feather)}px)`;
          }
          blurOverlay.style.webkitMaskImage = maskStr;
          blurOverlay.style.maskImage = maskStr;
          blurOverlay.style.opacity = Math.min(1.0, globalAlpha * 1.6).toFixed(2);
        }

        if (shockCtx && globalAlpha > 0.003) {
          // Camada vítrea sutil entre as duas linhas
          if (rInner > 2) {
            const midR = (rOuter + rInner) / 2;
            const bandWidth = rOuter - rInner;
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, midR, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
            shockCtx.lineWidth = bandWidth;
            shockCtx.globalAlpha = globalAlpha * 0.8;
            shockCtx.stroke();
          }

          // ===================================================================
          // APENAS DUAS LINHAS (BORDAS EXTERNA E INTERNA COM EFEITO LÍQUIDO 3D)
          // ===================================================================

          // 1. LINHA EXTERNA (Borda Dianteira da Onda)
          if (rOuter >= 2) {
            // 1.1 Trough / Vale da onda (Sombra óptica de profundidade logo atrás da crista)
            const rTrough = Math.max(1, rOuter - 5);
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rTrough, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(2, 6, 23, 0.45)';
            shockCtx.lineWidth = 10;
            shockCtx.globalAlpha = globalAlpha * 0.75;
            shockCtx.stroke();

            // 1.2 Meniscus / Corpo translúcido da onda (Refração ciano)
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rOuter, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
            shockCtx.lineWidth = 13;
            shockCtx.globalAlpha = globalAlpha * 0.8;
            shockCtx.stroke();

            // 1.3 Caustic shimmer (Iluminação difusa de água sob a luz)
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rOuter, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
            shockCtx.lineWidth = 4;
            shockCtx.globalAlpha = globalAlpha * 0.85;
            shockCtx.stroke();

            // 1.4 Specular highlight (Reflexo de luz vítreo puro no ápice da crista)
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rOuter, 0, Math.PI * 2);
            shockCtx.strokeStyle = '#FFFFFF';
            shockCtx.lineWidth = 1.3;
            shockCtx.globalAlpha = globalAlpha * 0.95;
            shockCtx.stroke();
          }

          // 2. LINHA INTERNA (Borda Traseira da Onda)
          if (rInner > 4) {
            // 2.1 Trough / Vale da onda interno
            const rInnerTrough = Math.max(1, rInner - 4);
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rInnerTrough, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(2, 6, 23, 0.40)';
            shockCtx.lineWidth = 8;
            shockCtx.globalAlpha = globalAlpha * 0.7;
            shockCtx.stroke();

            // 2.2 Meniscus / Corpo translúcido da borda interna
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rInner, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
            shockCtx.lineWidth = 11;
            shockCtx.globalAlpha = globalAlpha * 0.75;
            shockCtx.stroke();

            // 2.3 Caustic shimmer
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rInner, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
            shockCtx.lineWidth = 3.5;
            shockCtx.globalAlpha = globalAlpha * 0.8;
            shockCtx.stroke();

            // 2.4 Specular highlight
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, rInner, 0, Math.PI * 2);
            shockCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            shockCtx.lineWidth = 1.1;
            shockCtx.globalAlpha = globalAlpha * 0.9;
            shockCtx.stroke();
          }

          // Salpico / gota inicial no epicentro do botão de envio ao iniciar
          const dropAlpha = Math.max(0, 1 - prog / 0.12) * globalAlpha;
          if (dropAlpha > 0.01) {
            const dropR = 20 * (1 - prog / 0.12);
            const grad = shockCtx.createRadialGradient(ww.x, ww.y, 0, ww.x, ww.y, dropR);
            grad.addColorStop(0, `rgba(255, 255, 255, ${0.9 * dropAlpha})`);
            grad.addColorStop(0.35, `rgba(186, 230, 253, ${0.6 * dropAlpha})`);
            grad.addColorStop(0.7, `rgba(56, 189, 248, ${0.25 * dropAlpha})`);
            grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
            shockCtx.beginPath();
            shockCtx.arc(ww.x, ww.y, dropR, 0, Math.PI * 2);
            shockCtx.fillStyle = grad;
            shockCtx.globalAlpha = 1.0;
            shockCtx.fill();
          }
        }

        // Registra a onda de água para micro-ondulação sutil nos textos e elementos
        activeRings.push({
          x: ww.x,
          y: ww.y,
          radius: (rOuter + rInner) / 2,
          wavelength: spacing,
          alpha: globalAlpha,
          amplitude: 2.0,
          color: '#38BDF8'
        });
      }
    }

    // =========================================================================
    // 2. PINGOS DE DISSIPAÇÃO: ONDAS DINÂMICAS SUAVES (CRESCIMENTO LENTO)
    // =========================================================================
    for (let i = pings.length - 1; i >= 0; i--) {
      const p = pings[i];
      p.elapsed += dt;
      const totalProgress = p.elapsed / p.duration;

      if (totalProgress >= 1.0) {
        pings.splice(i, 1);
        continue;
      }

      // Ponto focal central da gota nos primeiros momentos (ponto luminoso suave, sem formar anel extra)
      const pCoreAlpha = Math.pow(1 - Math.min(1, p.elapsed / (p.duration * 0.25)), 1.8) * 0.95;
      if (pCoreAlpha > 0.01) {
        const flareR = 5 * (1 - p.elapsed / (p.duration * 0.25));
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, flareR);
        grad.addColorStop(0, `rgba(255, 255, 255, ${0.9 * pCoreAlpha})`);
        grad.addColorStop(0.5, `rgba(56, 189, 248, ${0.3 * pCoreAlpha})`);
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

        ctx.beginPath();
        ctx.arc(p.x, p.y, flareR, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.globalAlpha = 1.0;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = pCoreAlpha;
        ctx.fill();
      }

      // Anéis concêntricos desacelerando suavemente e desaparecendo conforme crescem (mais lentos!)
      if (p.rings && p.rings.length > 0) {
        for (let r = 0; r < p.rings.length; r++) {
          const ring = p.rings[r];
          const ringElapsed = p.elapsed - ring.delay;
          if (ringElapsed <= 0) continue;

          const ringDuration = p.duration - ring.delay;
          const ringProgress = Math.min(1, ringElapsed / ringDuration);

          // Expansão mais lenta que desacelera com elegância
          const ease = 1 - Math.pow(1 - ringProgress, 2.5);
          const radius = 2 + (ring.maxR - 2) * ease;
          const alpha = ring.maxAlpha * Math.pow(1 - ringProgress, 1.4);
          if (alpha <= 0.005) continue;

          const ringCol = r % 2 === 0 ? '#38BDF8' : '#34D399';
          const scale = ring.width / 1.4;

          // ===================================================================
          // EFEITO LÍQUIDO 3D NAS BORDAS/LINHAS DOS PINGOS
          // ===================================================================

          // 1. Trough / Vale da onda (Sombra óptica de profundidade atrás da crista)
          const rTrough = Math.max(1, radius - 3.5 * scale);
          ctx.beginPath();
          ctx.arc(p.x, p.y, rTrough, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.45)';
          ctx.lineWidth = 6 * scale;
          ctx.globalAlpha = alpha * 0.75;
          ctx.stroke();

          // 2. Meniscus / Corpo translúcido da onda (Refração ciano)
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.lineWidth = 8 * scale;
          ctx.globalAlpha = alpha * 0.8;
          ctx.stroke();

          // 3. Caustic shimmer (Iluminação difusa de água sob a luz)
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
          ctx.lineWidth = 2.8 * scale;
          ctx.globalAlpha = alpha * 0.85;
          ctx.stroke();

          // 4. Specular highlight (Reflexo de luz vítreo puro no ápice da crista)
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = Math.max(0.7, 1.2 * scale);
          ctx.globalAlpha = alpha * 0.95;
          ctx.stroke();

          // Registra o anel para micro-ondulação local nos caracteres
          activeRings.push({
            x: p.x,
            y: p.y,
            radius,
            wavelength: 18,
            alpha: alpha * 0.7,
            amplitude: 1.6,
            color: ringCol
          });
        }
      }
    }

    // =========================================================================
    // 3. MICRO-ONDULAÇÃO LÍQUIDA NOS CARACTERES E PALAVRAS SOB A ONDA
    // Flutuação orgânica e legível como folhas na superfície da água
    // =========================================================================
    if (activeRings.length === 0) {
      for (let j = 0; j < waveElements.length; j++) {
        const item = waveElements[j];
        if (item.active) {
          item.el.style.transform = '';
          item.el.style.textShadow = '';
          item.el.style.color = '';
          item.active = false;
        }
      }
    } else {
      for (let j = 0; j < waveElements.length; j++) {
        const item = waveElements[j];
        let maxLift = 0;
        let maxGlow = 0;
        let ringColor = '#38BDF8';

        for (let k = 0; k < activeRings.length; k++) {
          const ring = activeRings[k];
          const dx = item.cx - ring.x;
          const dy = item.cy - ring.y;
          const dist = Math.hypot(dx, dy);
          const deltaR = dist - ring.radius;
          const waveBand = (ring.wavelength || 24) * 1.3;

          // Se o elemento estiver sob a crista da onda líquida
          if (Math.abs(deltaR) < waveBand) {
            const u = Math.abs(deltaR) / waveBand; // 0 no topo, 1 na borda
            const envelope = Math.cos(u * Math.PI * 0.5); // Perfil suave
            const phase = deltaR / (ring.wavelength || 24);
            const lift = Math.sin(phase * Math.PI) * ring.amplitude * envelope * ring.alpha;
            const glow = envelope * ring.alpha;

            if (glow > maxGlow) {
              maxGlow = glow;
              maxLift = lift;
              ringColor = ring.color || '#38BDF8';
            }
          }
        }

        if (maxGlow > 0.03) {
          item.active = true;
          // Elevação hidrodinâmica sutil de 1.5 a 2.5px
          item.el.style.transform = `translate3d(0, ${(-maxLift).toFixed(2)}px, 0)`;
          const blur = Math.round(5 * maxGlow);
          item.el.style.textShadow = `0 0 ${blur}px ${ringColor}`;
          if (!item.isHighlight && item.isChar) {
            item.el.style.color = '#E0F2FE';
          }
        } else if (item.active) {
          item.el.style.transform = '';
          item.el.style.textShadow = '';
          item.el.style.color = '';
          item.active = false;
        }
      }
    }

    // =========================================================================
    // 4. FEIXES RETOS COM ABSORÇÃO DA CAUDA NO PONTO DE DISSIPAÇÃO
    // =========================================================================
    for (let i = packets.length - 1; i >= 0; i--) {
      const pkt = packets[i];

      let headX, headY, tailX, tailY;
      let currentAlpha = pkt.maxAlpha;

      if (pkt.state === 'traveling') {
        pkt.headDist += pkt.speed * dt;

        if (pkt.headDist >= pkt.targetDist) {
          const overshoot = pkt.headDist - pkt.targetDist;
          pkt.headDist = pkt.targetDist;
          pkt.state = 'collapsing';
          pkt.currentLength = Math.max(0, Math.min(pkt.length, pkt.targetDist) - overshoot);
          headX = pkt.destX;
          headY = pkt.destY;
          tailX = pkt.destX - pkt.dir.vx * pkt.currentLength;
          tailY = pkt.destY - pkt.dir.vy * pkt.currentLength;
        } else {
          headX = pkt.startX + pkt.dir.vx * pkt.headDist;
          headY = pkt.startY + pkt.dir.vy * pkt.headDist;
          const tailDist = Math.max(0, pkt.headDist - pkt.length);
          tailX = pkt.startX + pkt.dir.vx * tailDist;
          tailY = pkt.startY + pkt.dir.vy * tailDist;

          if (pkt.headDist < 35) {
            currentAlpha = (pkt.headDist / 35) * pkt.maxAlpha;
          }
        }
      } else if (pkt.state === 'collapsing') {
        headX = pkt.destX;
        headY = pkt.destY;

        pkt.currentLength -= pkt.speed * dt;

        if (pkt.currentLength <= 0) {
          createPing(pkt.destX, pkt.destY, pkt.color, 110, 4.4);
          packets.splice(i, 1);
          continue;
        }

        tailX = pkt.destX - pkt.dir.vx * pkt.currentLength;
        tailY = pkt.destY - pkt.dir.vy * pkt.currentLength;
      }

      const edgeMargin = 25;
      const distFromEdge = Math.min(headX, width - headX, headY, height - headY);
      if (distFromEdge < edgeMargin) {
        currentAlpha *= Math.max(0, distFromEdge / edgeMargin);
      }

      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(headX, headY);
      ctx.strokeStyle = pkt.color;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = currentAlpha * 0.85;
      ctx.stroke();

      if (pkt.state === 'collapsing') {
        const absorbProgress = Math.max(0, Math.min(1, 1 - (pkt.currentLength / pkt.length)));
        const haloAlpha = currentAlpha * (0.4 + 0.5 * absorbProgress);

        ctx.beginPath();
        ctx.arc(pkt.destX, pkt.destY, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = pkt.color;
        ctx.globalAlpha = haloAlpha * 0.45;
        ctx.fill();

        ctx.fillStyle = pkt.headColor;
        ctx.globalAlpha = currentAlpha;
        ctx.fillRect(pkt.destX - 1.5, pkt.destY - 1.5, 3, 3);

        ctx.fillStyle = pkt.color;
        ctx.globalAlpha = currentAlpha * 0.8;
        ctx.fillRect(tailX - 1, tailY - 1, 2, 2);
      } else {
        ctx.fillStyle = pkt.headColor;
        ctx.globalAlpha = currentAlpha;
        ctx.fillRect(headX - 1.5, headY - 1.5, 3, 3);
      }
    }

    ctx.globalAlpha = 1.0;
  }

  animId = requestAnimationFrame(animate);
}


/* ==========================================================================
   INTERAÇÃO DE MENUS E DROPDOWNS MULTI-NÍVEL (DESKTOP & TOUCH)
   ========================================================================== */
function initNavDropdowns() {
  const wrappers = document.querySelectorAll('.nav-dropdown-wrapper');
  if (!wrappers.length) return;

  // Fecha todos os dropdowns ao clicar fora
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-dropdown-wrapper')) {
      wrappers.forEach(w => {
        w.classList.remove('is-open');
        w.querySelectorAll('.nav-dropdown-group').forEach(g => g.classList.remove('is-open'));
      });
    }
  });

  // Touch / Mobile: toque no gatilho abre/fecha
  wrappers.forEach(wrapper => {
    const trigger = wrapper.querySelector('.has-dropdown');
    if (trigger) {
      trigger.addEventListener('click', (e) => {
        if (window.innerWidth <= 1024 || 'ontouchstart' in window) {
          if (!wrapper.classList.contains('is-open')) {
            e.preventDefault();
            wrappers.forEach(other => {
              if (other !== wrapper) other.classList.remove('is-open');
            });
            wrapper.classList.add('is-open');
          }
        }
      });
    }

    // Grupos internos (ex: Produtos e Serviços)
    const groups = wrapper.querySelectorAll('.nav-dropdown-group');
    groups.forEach(group => {
      const gHeader = group.querySelector('.nav-dropdown-group-header');
      if (gHeader) {
        gHeader.addEventListener('click', (e) => {
          if (window.innerWidth <= 1024 || 'ontouchstart' in window) {
            e.preventDefault();
            e.stopPropagation();
            const isOpen = group.classList.contains('is-open');
            groups.forEach(g => g.classList.remove('is-open'));
            if (!isOpen) group.classList.add('is-open');
          }
        });
      }
    });
  });
}


/* ==========================================================================
   INTERAÇÃO DE SHOWCASE DE TELAS REAIS & LIGHTBOX ZOOM
   ========================================================================== */
function initProjectShowcase() {
  const thumbBtns = document.querySelectorAll('.showcase-thumb-btn');
  const mainImg = document.getElementById('showcase-active-img');
  const urlSpan = document.getElementById('showcase-browser-url-text');
  const stepEl = document.getElementById('showcase-caption-step');
  const titleEl = document.getElementById('showcase-caption-title');
  const descEl = document.getElementById('showcase-caption-desc');

  thumbBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      thumbBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const imgSrc = btn.getAttribute('data-img');
      const urlText = btn.getAttribute('data-url');
      const step = btn.getAttribute('data-step');
      const title = btn.getAttribute('data-title');
      const desc = btn.getAttribute('data-desc');

      if (mainImg && imgSrc) {
        mainImg.style.opacity = '0.35';
        setTimeout(() => {
          mainImg.src = imgSrc;
          mainImg.alt = title || 'Visualização da Tela';
          mainImg.style.opacity = '1';
        }, 120);
      }
      if (urlSpan && urlText) urlSpan.textContent = urlText;
      if (stepEl && step) stepEl.textContent = step;
      if (titleEl && title) titleEl.textContent = title;
      if (descEl && desc) descEl.textContent = desc;
    });
  });

  // Lightbox Zoom
  const lightbox = document.getElementById('screenshot-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxClose = document.getElementById('lightbox-close');

  const openLightbox = (src, title) => {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    if (lightboxTitle) lightboxTitle.textContent = title || 'Visualização em Alta Definição';
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  };

  if (lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
  }
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && lightbox.classList.contains('open')) {
      closeLightbox();
    }
  });

  const zoomTriggers = document.querySelectorAll('[data-zoom-img]');
  zoomTriggers.forEach(el => {
    el.addEventListener('click', () => {
      const src = el.getAttribute('data-zoom-img');
      const title = el.getAttribute('data-zoom-title') || el.querySelector('img')?.alt || '';
      if (src) openLightbox(src, title);
    });
  });

  const mainViewport = document.getElementById('showcase-main-viewport');
  if (mainViewport && mainImg) {
    mainViewport.addEventListener('click', () => {
      openLightbox(mainImg.src, mainImg.alt || 'Visualização da Tela');
    });
  }
}
