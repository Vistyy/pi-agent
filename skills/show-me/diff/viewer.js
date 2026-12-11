(() => {
  const $ = (id) => document.getElementById(`lv-${id}`);
  const review = JSON.parse($('data').textContent),
    files = review.files;
  const nodes = [],
    buttons = [],
    treeRows = [],
    treeChecks = [],
    viewedBoxes = [],
    viewed = new Set(),
    locations = new Map();
  let layout = 'unified',
    mode = 'full',
    activeIndex = 0,
    selected,
    previous,
    initialized = false;
  const element = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  function button(label, fn, cls) {
    const b = element('button', label, cls);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  const pos = (i, side, line) => `lv-ln-${i}-${side}-${line}`;
  const pathAt = (f, side) => (side === 'old' ? f.old : f.next);
  function unifiedLines(row) {
    const n = Number(row.dataset.line);
    if (row.dataset.lineType === 'context')
      return [
        ['old', Number(row.dataset.altLine)],
        ['new', n],
      ];
    return [[row.dataset.lineType === 'change-deletion' ? 'old' : 'new', n]];
  }
  const brief = (s) => (/^[0-9a-f]{40,64}$/.test(s) ? s.slice(0, 7) : s);
  const fmt = (n) => n.toLocaleString('en-US');
  const rename = (f) => f.old && f.next && f.old !== f.next;
  const statusCode = (f) => (!f.old ? 'A' : !f.next ? 'D' : rename(f) ? 'R' : 'M');
  const name = (f) => (rename(f) ? `${f.old} → ${f.next}` : f.path);
  const fileSide = (f) => (!f.old ? 'new file' : !f.next ? 'old file' : 'file');
  const pathCount = new Map();
  for (const f of files) pathCount.set(f.path, (pathCount.get(f.path) || 0) + 1);
  const entry = (f) => (pathCount.get(f.path) > 1 ? `${name(f)} · ${fileSide(f)}` : name(f));
  const leafEntry = (f) => {
    const base = f.path.split('/').pop();
    const oldBase = f.old?.split('/').pop();
    const nextBase = f.next?.split('/').pop();
    const label = rename(f) && oldBase !== nextBase ? `${oldBase} → ${nextBase}` : base;
    return pathCount.get(f.path) > 1 ? `${label} · ${fileSide(f)}` : label;
  };
  function statBlocks(f) {
    const wrap = element('span', null, 'lv-diffbar-blocks');
    if (f.binary) return wrap;
    const total = f.added + f.removed;
    const addN = total ? Math.round((f.added / total) * 5) : 0;
    const delN = total && f.removed ? 5 - addN : 0;
    for (let k = 0; k < 5; k++) {
      wrap.append(element('i', null, k < addN ? 'a' : k < addN + delN ? 'd' : ''));
    }
    return wrap;
  }
  function updateProgress() {
    $('viewedCount').textContent = `${viewed.size}/${files.length} viewed`;
    $('progressFill').style.width = files.length ? `${(viewed.size / files.length) * 100}%` : '0%';
  }
  function setViewed(i, isViewed) {
    if (isViewed) viewed.add(i);
    else viewed.delete(i);
    nodes[i].classList.toggle('is-viewed', isViewed);
    treeRows[i].classList.toggle('is-viewed', isViewed);
    treeChecks[i].hidden = !isViewed;
    viewedBoxes[i].checked = isViewed;
    if (isViewed) nodes[i].open = false;
    updateProgress();
  }
  function openNote(i, side, line, anchor, code) {
    const path = side === 'file' ? name(files[i]) : pathAt(files[i], side),
      label = `${path} · ${line == null ? fileSide(files[i]) : `${side} line ${line}`}`;
    selected = { anchor, label };
    $('noteAt').textContent = label;
    $('quote').textContent = code?.textContent.trim().slice(0, 320) || '';
    $('quote').hidden = line == null;
    $('noteBody').value = '';
    $('queue').disabled = typeof window.lavish?.queuePrompt !== 'function';
    $('offline').hidden = !$('queue').disabled;
    $('note').showModal();
    $('noteBody').focus();
  }
  $('cancel').onclick = () => $('note').close();
  $('noteForm').onsubmit = (e) => {
    e.preventDefault();
    const text = $('noteBody').value.trim();
    if (!text || !selected || !window.lavish?.queuePrompt) return;
    const { anchor, label } = selected,
      range = `${brief(review.base)}..${brief(review.head)}`;
    window.lavish.queuePrompt(`${review.repo} ${range} | ${label}\n${text}`, {
      element: anchor,
      selector: `#lv-files[data-patch="${review.digest}"][data-base="${review.base}"][data-head="${review.head}"] #${anchor.id}`,
      tag: 'diff-note',
      text: label,
    });
    $('note').close();
    $('receipt').textContent = `Queued in Lavish: ${label}`;
    selected = null;
  };
  function draw(i) {
    const f = files[i],
      body = $(`body-${i}`),
      source = $(`patch-${i}-${layout}`) || $(`patch-${i}-unified`);
    const key = source?.id || 'metadata';
    if (body.dataset.drawn === key) return;
    body.dataset.drawn = key;
    for (const k of body.querySelectorAll('.linebutton')) locations.delete(k.id);
    const hdr = element('div', null, 'lv-fileinfo');
    const kind = !f.old ? 'Added' : !f.next ? 'Deleted' : rename(f) ? 'Renamed' : 'Modified';
    const modes = [...new Set([f.oldMode, f.newMode].filter(Boolean))].join(' → ');
    const fileButton = button('Note on file', () => openNote(i, 'file', null, fileButton));
    fileButton.id = `lv-fn-${i}`;
    hdr.append(element('span', [kind, modes].filter(Boolean).join(' · ')), fileButton);
    body.replaceChildren(hdr);
    if (!source) {
      const box = element('div', null, 'lv-binary');
      if (f.preview) {
        const img = element('img');
        img.src = f.preview.url;
        img.alt = f.path;
        box.append(img);
      }
      box.append(
        element(
          'span',
          f.binary
            ? `${f.preview ? `${fmt(f.preview.size)} bytes. ` : ''}Binary change; the raw patch includes Git's binary data.`
            : 'No changed text lines.',
        ),
      );
      body.append(box);
      return;
    }
    const root = element('div', null, 'diffroot');
    root.append(source.content.cloneNode(true));
    let first = true;
    for (const column of root.querySelectorAll('code[data-code]')) {
      const rows = new Map(
        [...column.querySelectorAll('[data-content]>[data-line]')].map((e) => [e.dataset.lineIndex, e]),
      );
      for (const g of column.querySelectorAll('[data-gutter]>[data-column-number]')) {
        const row = rows.get(g.dataset.lineIndex),
          n = Number(row.dataset.line),
          type = row.dataset.lineType;
        let sides;
        if (column.hasAttribute('data-deletions')) sides = [['old', n]];
        else if (column.hasAttribute('data-additions')) sides = [['new', n]];
        else sides = unifiedLines(row);
        const wrap = element('div', null, 'lv-gutter');
        for (const [side, line] of sides) {
          const id = pos(i, side, line),
            prefix = type === 'context' ? '' : side === 'old' ? '−' : '+';
          const b = button(prefix + line, () => openNote(i, side, line, b, row), 'linebutton');
          b.id = id;
          b.dataset.side = side;
          b.tabIndex = first ? 0 : -1;
          first = false;
          const label = `Comment on ${pathAt(f, side)}, ${side} line ${line}`;
          b.setAttribute('aria-label', label);
          b.title = label;
          wrap.append(b);
          locations.set(id, { button: b, row });
        }
        g.replaceChildren(wrap);
      }
    }
    root.addEventListener('focusin', (e) => {
      if (!e.target.matches('.linebutton')) return;
      root.querySelector('.linebutton[tabindex="0"]')?.setAttribute('tabindex', '-1');
      e.target.tabIndex = 0;
    });
    root.addEventListener('keydown', (e) => {
      if (
        !e.target.matches('.linebutton') ||
        !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)
      )
        return;
      e.preventDefault();
      const current = e.target,
        gutter = current.closest('[data-column-number]');
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const side = e.key === 'ArrowLeft' ? 'old' : 'new';
        const split = root.querySelector('pre').dataset.diffType === 'split';
        const sameRow = split
          ? [...root.querySelectorAll('[data-column-number]')].filter(
              (g) => g.dataset.lineIndex.split(',')[1] === gutter.dataset.lineIndex.split(',')[1],
            )
          : [gutter];
        sameRow
          .map((g) => g.querySelector(`button[data-side="${side}"]`))
          .find(Boolean)
          ?.focus();
        return;
      }
      const rows = [...gutter.closest('[data-gutter]').querySelectorAll('[data-column-number]')];
      const index =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? rows.length - 1
            : rows.indexOf(gutter) + (e.key === 'ArrowDown' ? 1 : -1);
      const next = rows[Math.max(0, Math.min(index, rows.length - 1))];
      (
        next.querySelector(`button[data-side="${current.dataset.side}"]`) || next.querySelector('button')
      ).focus();
    });
    body.append(root);
  }
  function buildTree() {
    const root = { dirs: new Map(), items: [] };
    files.forEach((f, i) => {
      const parts = f.path.split('/');
      let cur = root;
      for (let k = 0; k < parts.length - 1; k++) {
        const seg = parts[k];
        if (!cur.dirs.has(seg)) cur.dirs.set(seg, { dirs: new Map(), items: [] });
        cur = cur.dirs.get(seg);
      }
      cur.items.push(i);
    });
    function renderNode(node, container) {
      for (const [seg, child] of node.dirs) {
        let label = seg,
          target = child;
        while (target.items.length === 0 && target.dirs.size === 1) {
          const [[nextSeg, nextChild]] = target.dirs;
          label += '/' + nextSeg;
          target = nextChild;
        }
        const details = element('details', null, 'lv-dir');
        details.open = true;
        details.append(element('summary', label));
        const kids = element('div', null, 'lv-dir-children');
        renderNode(target, kids);
        details.append(kids);
        container.append(details);
      }
      for (const i of node.items) {
        const f = files[i],
          sc = statusCode(f);
        const row = element('div', null, 'lv-tree-row');
        const badge = element('span', sc, `lv-badge lv-badge-${sc}`);
        const b = button(leafEntry(f), () => jump(i));
        b.title = entry(f);
        const stat = element('span', null, 'lv-tree-stat');
        if (f.binary) stat.append(element('span', 'bin'));
        else {
          if (f.added) stat.append(element('span', `+${f.added}`, 'lv-add'));
          if (f.removed) stat.append(element('span', `−${f.removed}`, 'lv-del'));
        }
        const chk = element('span', '✓', 'lv-check');
        chk.hidden = true;
        row.append(badge, b, stat, chk);
        buttons[i] = b;
        treeRows[i] = row;
        treeChecks[i] = chk;
        container.append(row);
      }
    }
    renderNode(root, $('paths'));
  }
  function filter() {
    const q = $('filterFiles').value.trim().toLowerCase();
    let count = 0;
    files.forEach((f, i) => {
      const hit = entry(f).toLowerCase().includes(q);
      nodes[i].hidden = treeRows[i].hidden = !hit;
      if (hit) count++;
    });
    for (const dir of [...$('paths').querySelectorAll('details.lv-dir')].reverse()) {
      dir.hidden = ![...dir.querySelectorAll('.lv-tree-row')].some((r) => !r.hidden);
    }
    $('fileCount').textContent = q ? `${count}/${files.length}` : String(files.length);
    $('noFiles').hidden = count > 0;
    $('noFiles').textContent = files.length
      ? 'No paths match this filter.'
      : 'No changes in this comparison.';
  }
  function formatFilePath(f) {
    const wrap = element('strong', null, 'lv-filepath');
    const full = entry(f);
    const slash = full.lastIndexOf('/');
    if (slash >= 0 && !rename(f)) {
      wrap.append(element('span', full.slice(0, slash + 1), 'lv-path-dir'), full.slice(slash + 1));
    } else {
      wrap.textContent = full;
    }
    return wrap;
  }
  function init() {
    if (initialized) return;
    initialized = true;
    files.forEach((f, i) => {
      const sc = statusCode(f);
      const d = element('details', null, 'file');
      d.id = `lv-file-${i}`;
      const title = element('summary');
      const kind = element('span', null, 'kind');
      if (f.binary) kind.append(element('span', 'binary'));
      else {
        kind.append(
          element('span', `+${f.added}`, 'lv-add'),
          element('span', `−${f.removed}`, 'lv-del'),
          statBlocks(f),
        );
      }
      const viewedLabel = element('label', null, 'lv-viewed');
      const chk = element('input');
      chk.type = 'checkbox';
      chk.setAttribute('aria-label', `Mark ${entry(f)} as viewed`);
      chk.onchange = () => {
        activeIndex = i;
        setViewed(i, chk.checked);
      };
      viewedLabel.onclick = (e) => e.stopPropagation();
      viewedLabel.append(chk, 'Viewed');
      viewedBoxes[i] = chk;
      title.onclick = () => {
        activeIndex = i;
      };
      title.append(element('span', sc, `lv-badge lv-badge-${sc}`), formatFilePath(f), kind, viewedLabel);
      const body = element('div');
      body.id = `lv-body-${i}`;
      d.append(title, body);
      nodes.push(d);
      $('files').append(d);
      d.ontoggle = () => {
        if (d.open) draw(i);
      };
      d.open = true;
      draw(i);
    });
    buildTree();
    updateProgress();
    filter();
    if (matchMedia('(max-width:720px)').matches) $('fileList').open = false;
  }
  function setMode(nextMode) {
    const changed = nextMode !== mode;
    mode = nextMode;
    const showStory = mode === 'story' || mode === 'split';
    const showFull = mode === 'full' || mode === 'split';
    $('workspace').classList.toggle('is-split', mode === 'split');
    $('story').hidden = !showStory;
    $('full').hidden = !showFull;
    $('storyTab').setAttribute('aria-pressed', String(mode === 'story'));
    $('splitTab').setAttribute('aria-pressed', String(mode === 'split'));
    $('diffTab').setAttribute('aria-pressed', String(mode === 'full'));
    if (showFull) init();
    if (changed) {
      if (mode === 'split') $('fileList').open = false;
      else if (mode === 'full' && !matchMedia('(max-width:720px)').matches) $('fileList').open = true;
      if (mode !== 'split') window.scrollTo(0, 0);
    }
  }
  function startNavigation() {
    setMode(mode === 'split' ? 'split' : 'full');
    previous?.classList.remove('highlight');
    previous = undefined;
    for (const b of buttons) b.removeAttribute('aria-current');
    $('receipt').textContent = '';
  }
  function jump(i, side, line) {
    startNavigation();
    activeIndex = i;
    if (nodes[i].hidden) {
      $('filterFiles').value = '';
      filter();
    }
    buttons[i].setAttribute('aria-current', 'location');
    nodes[i].open = true;
    draw(i);
    const target = locations.get(pos(i, side, line));
    previous = target?.row;
    previous?.classList.add('highlight');
    const at = target?.button || nodes[i].querySelector('summary');
    at.focus({ preventScroll: true });
    (target?.row || nodes[i]).scrollIntoView({ block: target ? 'center' : 'start' });
    if (line && !target)
      $('receipt').textContent = `Line ${line} is outside the visible diff for ${pathAt(files[i], side)}.`;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-diff-path]');
    if (!a) return;
    const side = a.dataset.diffSide || 'new',
      path = a.dataset.diffPath,
      line = Number(a.dataset.diffLine) || undefined;
    let i = files.findIndex((f) => pathAt(f, side) === path);
    if (i < 0 && !line && !a.dataset.diffSide) i = files.findIndex((f) => f.old === path);
    e.preventDefault();
    if (i >= 0) jump(i, side, line);
    else {
      startNavigation();
      $('receipt').textContent = `No ${side} path ${path} in this comparison.`;
    }
  });
  document.addEventListener('keydown', (e) => {
    if ($('note').open) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey)
      return;
    if (mode === 'story') return;
    if (e.key === '/') {
      e.preventDefault();
      $('fileList').open = true;
      $('filterFiles').focus();
      return;
    }
    const visible = files.map((_, i) => i).filter((i) => !nodes[i].hidden);
    if (!visible.length) return;
    if (e.key === 'j' || e.key === 'k') {
      e.preventDefault();
      const posIdx = visible.indexOf(activeIndex);
      const next =
        e.key === 'j'
          ? visible[Math.min(visible.length - 1, posIdx < 0 ? 0 : posIdx + 1)]
          : visible[Math.max(0, posIdx < 0 ? 0 : posIdx - 1)];
      jump(next);
    } else if (e.key === 'v') {
      if (!nodes[activeIndex] || nodes[activeIndex].hidden) return;
      e.preventDefault();
      setViewed(activeIndex, !viewed.has(activeIndex));
    }
  });
  $('layout').onchange = () => {
    layout = $('layout').value;
    for (const [i, d] of nodes.entries()) if (d.open) draw(i);
  };
  $('filterFiles').oninput = filter;
  for (const [id, on] of [
    ['fold', false],
    ['expand', true],
  ])
    $(id).onclick = () =>
      nodes.forEach((d, i) => {
        if (!d.hidden) {
          d.open = on;
          if (on) draw(i);
        }
      });
  $('rawToggle').onclick = () => {
    const p = $('rawPanel'),
      t = $('rawText');
    p.hidden = !p.hidden;
    $('rawToggle').setAttribute('aria-expanded', String(!p.hidden));
    if (!p.hidden) {
      if (!t.value)
        t.value = new TextDecoder().decode(Uint8Array.from(atob(review.raw), (c) => c.charCodeAt(0)));
      t.focus();
      t.select();
    }
  };
  $('files').dataset.patch = review.digest;
  $('files').dataset.base = review.base;
  $('files').dataset.head = review.head;
  $('count').textContent = `(${files.length})`;
  $('comparison').textContent =
    `${brief(review.base)} → ${brief(review.head)} · ${files.length} files · +${fmt(files.reduce((n, f) => n + f.added, 0))} −${fmt(files.reduce((n, f) => n + f.removed, 0))}`;
  for (const host of $('story').querySelectorAll('[data-diff-excerpt]')) {
    const side = host.dataset.side || 'new',
      path = host.dataset.diffExcerpt,
      first = Number(host.dataset.first),
      last = Number(host.dataset.last);
    const i = files.findIndex((f) => pathAt(f, side) === path),
      fragment = $(`patch-${i}-unified`)?.content.cloneNode(true);
    const content = fragment?.querySelector('[data-content]'),
      gutter = fragment?.querySelector('[data-gutter]');
    const numbers = new Map();
    const rows = [...(content?.querySelectorAll(':scope > [data-line]') || [])].filter((row) => {
      const location = unifiedLines(row).find(([s]) => s === side);
      if (!location || location[1] < first || location[1] > last) return false;
      numbers.set(row.dataset.lineIndex, location[1]);
      row.dataset.line = location[1];
      return true;
    });
    if (!rows.length) {
      host.textContent = `No ${side} lines ${first}–${last} in the captured diff for ${path}.`;
      continue;
    }
    const cells = [...gutter.querySelectorAll(':scope > [data-column-number]')].filter((g) =>
      numbers.has(g.dataset.lineIndex),
    );
    for (const cell of cells) {
      const n = numbers.get(cell.dataset.lineIndex);
      cell.dataset.columnNumber = n;
      cell.querySelector('[data-line-number-content]').textContent = n;
    }
    gutter.replaceChildren(...cells);
    content.replaceChildren(...rows);
    gutter.style.gridRow = content.style.gridRow = `span ${rows.length}`;
    host.classList.add('diffroot');
    host.replaceChildren(fragment);
    const firstRendered = numbers.values().next().value ?? first;
    const card = element('div', null, 'lv-excerpt-card');
    const bar = element('div', null, 'lv-excerpt-hdr');
    const openBtn = element('button', 'Open in diff');
    openBtn.type = 'button';
    openBtn.dataset.diffPath = path;
    openBtn.dataset.diffSide = side;
    openBtn.dataset.diffLine = String(firstRendered);
    bar.append(element('span', `${path}:${first}–${last}`), openBtn);
    host.before(card);
    card.append(bar, host);
  }
  $('storyTab').hidden = !review.story;
  $('splitTab').hidden = !review.story;
  $('storyTab').onclick = () => setMode('story');
  $('splitTab').onclick = () => setMode('split');
  $('diffTab').onclick = () => setMode('full');
  setMode(review.story ? 'story' : 'full');
})();
