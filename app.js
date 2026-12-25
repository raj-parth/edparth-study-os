(() => {
  const chapters = window.EDPARTH_CHAPTERS || [];
  const routineBlocks = window.EDPARTH_ROUTINE_BLOCKS || [];
  const DB = window.EdParthDB;

  let state = DB.loadState();
  let currentDate = todayISO();
  let bankSubjectFilter = 'All';
  let bankRatingFilter = 'All';
  let bankQuery = '';

  let masterySubjectFilter = 'Physics';
  let masteryChemSubFilter = 'Chemistry';
  let masteryRatingFilter = 'All';
  let masteryQuery = '';
  let resourceSubjectFilter = 'All';

  // Pomodoro state
  let pomoSecondsLeft = 25 * 60;
  let pomoBaseMinutes = 25;
  let pomoTimer = null;

  // Helpers
  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function shiftISO(iso, deltaDays) {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function formatHour(h) {
    const hr = ((Number(h) % 24) + 24) % 24;
    const period = hr >= 12 ? 'PM' : 'AM';
    const h12 = hr % 12 === 0 ? 12 : hr % 12;
    return `${String(h12).padStart(2, '0')}:00 ${period}`;
  }

  function formatMinutes12h(totalMins) {
    const mins = ((Math.round(totalMins) % (24 * 60)) + (24 * 60)) % (24 * 60);
    const hr24 = Math.floor(mins / 60);
    const m = mins % 60;
    const period = hr24 >= 12 ? 'PM' : 'AM';
    const h12 = hr24 % 12 === 0 ? 12 : hr24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  }

  function formatTimeRange(startHour, duration) {
    const startMins = Math.round(Number(startHour) * 60);
    const endMins = startMins + Math.round((Number(duration) || 1) * 60);
    return `${formatMinutes12h(startMins)} – ${formatMinutes12h(endMins)}`;
  }

  let lastObservedHour = new Date().getHours();
  function updateLiveClock() {
    const now = new Date();
    const timeEl = document.getElementById('liveClockTime');
    const dateEl = document.getElementById('liveClockDate');
    if (timeEl) {
      timeEl.textContent = now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }
    if (dateEl) {
      dateEl.textContent = now.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
      }) + ' • 24h JEE Revision';
    }
    const rail = document.getElementById('dayProgressRail');
    if (rail) {
      const pct = Math.min(100, Math.max(4, ((now.getHours() * 60 + now.getMinutes()) / (24 * 60)) * 100));
      rail.style.height = `${pct.toFixed(1)}%`;
    }
    if (now.getHours() !== lastObservedHour) {
      lastObservedHour = now.getHours();
      if (currentDate === todayISO()) renderTimeline();
    }
  }

  function subjectClass(sub) {
    if (sub === 'Physics') return 'phy';
    if (sub === 'Chemistry') return 'chem';
    if (sub === 'Maths') return 'math';
    return 'routine';
  }

  function getMastery(chId) {
    return state.mastery[chId] || { rating: 'none', qp: false, pyq: false, sn: false, mock: false };
  }

  function persist() {
    DB.saveState(state);
  }

  function toast(msg) {
    const c = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  // ==================== THEME & COUNTDOWN ====================
  const VALID_THEMES = ['bento', 'rose', 'matcha', 'lavender', 'sky', 'dark'];
  const THUNDER_PALETTES = {
    bento: { colors: ['#0071e3', '#38bdf8', '#6366f1'], glow: 'rgba(0, 113, 227, 0.25)' },
    rose: { colors: ['#e11d48', '#be185d', '#fb7185'], glow: 'rgba(225, 29, 72, 0.45)' },
    matcha: { colors: ['#15803d', '#2f6f4e', '#22c55e'], glow: 'rgba(47, 111, 78, 0.42)' },
    lavender: { colors: ['#6d28d9', '#9333ea', '#a855f7'], glow: 'rgba(109, 40, 217, 0.45)' },
    sky: { colors: ['#0284c7', '#0ea5e9', '#38bdf8'], glow: 'rgba(2, 132, 199, 0.45)' },
    dark: { colors: ['#60a5fa', '#38bdf8', '#a78bfa'], glow: 'rgba(96, 165, 250, 0.4)' },
  };

  function fillThunderContainer(el, count, palette, seedOffset, isFg) {
    if (!el) return;
    el.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const bolt = document.createElement('div');
      bolt.className = 'thunder-bolt';
      bolt.style.setProperty('--thunder-color', palette.colors[i % palette.colors.length]);
      bolt.style.setProperty('--thunder-glow', palette.glow);
      bolt.style.left = `${((i + seedOffset) * 3.7 + (i % 5) * 2.1) % 97}%`;
      bolt.style.animationDuration = `${(isFg ? 4.2 : 5.4) + (i % 5) * 1.3}s`;
      bolt.style.animationDelay = `${-((i * 0.85) % 9)}s`;
      const size = Math.round((isFg ? 18 : 20) * (0.75 + (i % 4) * 0.2));
      bolt.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
      el.appendChild(bolt);
    }
  }

  function renderPetals(theme) {
    if (theme === 'bento') {
      const l1 = document.getElementById('petalsLayer');
      const l2 = document.getElementById('petalsForeground');
      if (l1) l1.innerHTML = '';
      if (l2) l2.innerHTML = '';
      return;
    }
    const palette = THUNDER_PALETTES[theme] || THUNDER_PALETTES.rose;
    fillThunderContainer(document.getElementById('petalsLayer'), 16, palette, 0, false);
    fillThunderContainer(document.getElementById('petalsForeground'), 8, palette, 3, true);
  }

  function applyTheme() {
    const theme = VALID_THEMES.includes(state.theme) ? state.theme : 'bento';
    document.documentElement.setAttribute('data-theme', theme);
    const sel = document.getElementById('themeSelect');
    if (sel) sel.value = theme;
    renderPetals(theme);
  }

  function renderCountdown() {
    const target = new Date(state.examDate + 'T00:00:00');
    const now = new Date();
    const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
    const shortEl = document.getElementById('examDaysShort');
    const fullEl = document.getElementById('heroCountdownFull');
    if (shortEl) shortEl.textContent = diff >= 0 ? `${diff}d` : 'JEE';
    if (fullEl) fullEl.textContent = diff >= 0 ? `${diff} days to JEE (${state.examDate})` : `JEE Target: ${state.examDate}`;
  }

  // ==================== NAVIGATION ====================
  document.querySelectorAll('.nav-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-pill').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`view-${btn.dataset.view}`).classList.add('active');
      if (btn.dataset.view === 'mastery' && btn.dataset.subject) {
        masterySubjectFilter = btn.dataset.subject;
        masteryChemSubFilter = 'Chemistry';
        document.querySelectorAll('#masteryChemFilters .chip').forEach((c) => {
          c.classList.toggle('active', c.dataset.sub === 'Chemistry');
        });
        renderMastery();
      }
    });
  });

  const heroFocusBtn = document.getElementById('btnHeroStartFocus');
  if (heroFocusBtn) {
    heroFocusBtn.addEventListener('click', () => {
      document.querySelectorAll('.nav-pill').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
      const focusNav = document.querySelector('.nav-pill[data-view="focus"]');
      if (focusNav) focusNav.classList.add('active');
      document.getElementById('view-focus').classList.add('active');
    });
  }

  document.getElementById('themeSelect').addEventListener('change', (e) => {
    state.theme = e.target.value;
    persist();
    applyTheme();
  });

  document.getElementById('btnExamDate').addEventListener('click', () => {
    const val = prompt('Enter Target JEE Date (YYYY-MM-DD):', state.examDate);
    if (val && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) {
      state.examDate = val.trim();
      persist();
      renderCountdown();
      toast('Target JEE date updated!');
    }
  });

  // ==================== 24H PLANNER: CHAPTER BANK ====================
  function renderBank() {
    const listEl = document.getElementById('bankList');
    const items = bankSubjectFilter === 'Routine'
      ? routineBlocks.map((r) => ({ ...r, isRoutine: true }))
      : [
          ...(bankSubjectFilter === 'All' ? routineBlocks.map((r) => ({ ...r, isRoutine: true })) : []),
          ...chapters.map((c) => ({ ...c, isRoutine: false })),
        ];

    const filtered = items.filter((item) => {
      if (bankSubjectFilter !== 'All' && bankSubjectFilter !== 'Routine') {
        if (['Physical', 'Inorganic', 'Organic'].includes(bankSubjectFilter)) {
          if (item.subCategory !== bankSubjectFilter) return false;
        } else if (item.subject !== bankSubjectFilter) {
          return false;
        }
      }
      if (!item.isRoutine && bankRatingFilter !== 'All') {
        const m = getMastery(item.id);
        if (m.rating !== bankRatingFilter) return false;
      }
      if (bankQuery) {
        const q = bankQuery.toLowerCase();
        if (!item.name.toLowerCase().includes(q) && !item.subCategory.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    document.getElementById('bankCountBadge').textContent = filtered.length;
    listEl.innerHTML = '';

    let lastSection = '';
    filtered.forEach((item) => {
      const secName = item.isRoutine ? 'Routine & Mocks' : (item.subject === 'Chemistry' ? `${item.subCategory} Chemistry` : item.subject);
      if (bankSubjectFilter === 'All' && secName !== lastSection) {
        lastSection = secName;
        const hdr = document.createElement('div');
        hdr.className = 'bank-section-divider';
        hdr.textContent = secName;
        listEl.appendChild(hdr);
      }
      const m = item.isRoutine ? null : getMastery(item.id);
      const div = document.createElement('div');
      div.className = 'bank-item';
      div.draggable = true;

      const ratingTag = m && m.rating !== 'none' ? `• ${m.rating.toUpperCase()}` : '';
      const dateTag = item.targetLabel ? `• 📅 ${item.targetLabel}` : '';
      div.innerHTML = `
        <div>
          <div class="bank-item-title">${item.isRoutine ? '' : `${item.num}. `}${item.name}</div>
          <div class="bank-item-meta">
            <span class="sub-pill ${subjectClass(item.subject)}">${item.subCategory}</span>
            <span>${dateTag} ${ratingTag}</span>
          </div>
        </div>
        <button class="quick-add-btn" title="Add to next free hour">+ Add</button>
      `;

      div.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('application/json', JSON.stringify({
          type: 'bank',
          chapterId: item.id,
          title: item.name,
          subject: item.subject,
          subCategory: item.subCategory,
          duration: item.defaultDuration || 1,
        }));
      });

      div.querySelector('.quick-add-btn').addEventListener('click', () => {
        addBlockToNextFreeHour({
          chapterId: item.id,
          title: item.name,
          subject: item.subject,
          subCategory: item.subCategory,
          duration: item.defaultDuration || 1,
        });
      });

      listEl.appendChild(div);
    });
  }

  function getDayPlan(dateStr = currentDate) {
    return state.plansByDate[dateStr] || [];
  }

  function setDayPlan(blocks, dateStr = currentDate) {
    state.plansByDate[dateStr] = blocks;
    persist();
    renderTimeline();
  }

  const TIMELINE_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2];
  const DAY_CAPACITY_HOURS = 18.5; // 8:00 AM to 2:30 AM

  function addBlockToNextFreeHour(payload) {
    const blocks = [...getDayPlan()];
    const usedHours = new Set(blocks.map((b) => b.startHour));
    let targetHour = 8;
    for (const h of TIMELINE_HOURS) {
      if (!usedHours.has(h)) {
        targetHour = h;
        break;
      }
    }
    blocks.push({
      uid: 'blk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      chapterId: payload.chapterId,
      title: payload.title,
      subject: payload.subject,
      subCategory: payload.subCategory || payload.subject,
      startHour: targetHour,
      duration: payload.duration || 1,
      focusType: payload.subject === 'Routine' ? 'Rest/Mock' : 'Revision',
      done: false,
    });
    setDayPlan(blocks);
    toast(`Added "${payload.title}" at ${formatHour(targetHour)}`);
  }

  // ==================== 24H TIMELINE & ALLOCATION ====================
  function renderAllocationBar() {
    const blocks = getDayPlan();
    let phy = 0, chem = 0, math = 0, routine = 0;
    blocks.forEach((b) => {
      const dur = Number(b.duration) || 1;
      if (b.subject === 'Physics') phy += dur;
      else if (b.subject === 'Chemistry') chem += dur;
      else if (b.subject === 'Maths') math += dur;
      else routine += dur;
    });

    const total = +(phy + chem + math + routine).toFixed(1);
    const free = Math.max(0, +(DAY_CAPACITY_HOURS - total).toFixed(1));

    const hrsPhy = document.getElementById('hrsPhy');
    const hrsChem = document.getElementById('hrsChem');
    const hrsMath = document.getElementById('hrsMath');
    const hrsRoutine = document.getElementById('hrsRoutine');
    const hrsFree = document.getElementById('hrsFree');
    if (hrsPhy) hrsPhy.textContent = `${phy}h`;
    if (hrsChem) hrsChem.textContent = `${chem}h`;
    if (hrsMath) hrsMath.textContent = `${math}h`;
    if (hrsRoutine) hrsRoutine.textContent = `${routine}h`;
    if (hrsFree) hrsFree.textContent = `${free}h`;
    document.getElementById('allocSummaryText').textContent = `${total}h planned / ${DAY_CAPACITY_HOURS}h (8:00 AM – 2:30 AM)`;

    const dockPhy = document.getElementById('dockPhy');
    const dockChem = document.getElementById('dockChem');
    const dockMath = document.getElementById('dockMath');
    const miniPlanned = document.getElementById('miniPlanned');
    if (dockPhy) dockPhy.textContent = `${phy}h`;
    if (dockChem) dockChem.textContent = `${chem}h`;
    if (dockMath) dockMath.textContent = `${math}h`;
    if (miniPlanned) miniPlanned.textContent = `${total}h / ${DAY_CAPACITY_HOURS}h`;

    const nowHr = new Date().getHours();
    const activeBlock = blocks.find((b) => {
      const s = Number(b.startHour);
      const dur = Number(b.duration) || 1;
      const e = s + dur;
      return (nowHr >= s && nowHr < e) || (e > 24 && nowHr < (e % 24));
    });
    const heroTitle = document.getElementById('heroNowTitle');
    const heroSub = document.getElementById('heroNowSub');
    if (heroTitle && heroSub) {
      if (activeBlock) {
        heroTitle.textContent = activeBlock.title;
        heroSub.textContent = `${formatTimeRange(activeBlock.startHour, activeBlock.duration)} • ${activeBlock.subCategory} (${activeBlock.focusType || 'Revision'})`;
      } else {
        heroTitle.textContent = 'Study Desk (8 AM – 2:30 AM)';
        heroSub.textContent = `${total}h planned / ${DAY_CAPACITY_HOURS}h • Drag chapters into any slot below`;
      }
    }

    const denom = Math.max(DAY_CAPACITY_HOURS, total);
    const track = document.getElementById('allocTrack');
    track.innerHTML = `
      <div class="alloc-seg phy" style="width:${(phy / denom) * 100}%"></div>
      <div class="alloc-seg chem" style="width:${(chem / denom) * 100}%"></div>
      <div class="alloc-seg math" style="width:${(math / denom) * 100}%"></div>
      <div class="alloc-seg routine" style="width:${(routine / denom) * 100}%"></div>
    `;
  }

  function renderTimeline() {
    renderAllocationBar();
    const container = document.getElementById('timelineSlots');
    const blocks = getDayPlan();
    container.innerHTML = '';

    const nowHour = new Date().getHours();
    const isToday = currentDate === todayISO();

    TIMELINE_HOURS.forEach((hour) => {
      const slot = document.createElement('div');
      slot.className = `hour-slot${isToday && hour === nowHour ? ' is-now' : ''}`;
      slot.dataset.hour = hour;

      const labelWrap = document.createElement('div');
      labelWrap.className = 'hour-label-wrap';
      const label = document.createElement('div');
      label.className = 'hour-label';
      label.textContent = hour === 2 ? '02:00–02:30 AM' : formatHour(hour);
      labelWrap.appendChild(label);
      if (isToday && hour === nowHour) {
        const nowBadge = document.createElement('span');
        nowBadge.className = 'now-badge';
        nowBadge.textContent = 'NOW';
        labelWrap.appendChild(nowBadge);
      }

      const content = document.createElement('div');
      content.className = 'slot-content';

      const hourBlocks = blocks.filter((b) => Number(b.startHour) === hour);
      if (hourBlocks.length === 0) {
        const ph = document.createElement('div');
        ph.className = 'slot-placeholder';
        ph.textContent = 'Drop chapter here...';
        content.appendChild(ph);
      } else {
        hourBlocks.forEach((blk) => {
          const card = document.createElement('div');
          card.className = `scheduled-block ${subjectClass(blk.subject)} ${blk.done ? 'done' : ''}`;
          card.draggable = true;

          const durOptions = [0.5, 1, 1.5, 2, 2.5, 3, 4];
          const startOptions = TIMELINE_HOURS.map((h) =>
            `<option value="${h}" ${Number(blk.startHour) === h ? 'selected' : ''}>From ${formatHour(h)}</option>`
          ).join('');
          const endOptions = durOptions.map((d) => {
            const endMins = (Number(blk.startHour) + d) * 60;
            return `<option value="${d}" ${Number(blk.duration) === d ? 'selected' : ''}>To ${formatMinutes12h(endMins)}</option>`;
          }).join('');

          card.innerHTML = `
            <div class="block-main">
              <input type="checkbox" ${blk.done ? 'checked' : ''} title="Mark completed" />
              <div>
                <div class="block-title">${blk.title}</div>
                <div class="block-sub">
                  <span class="time-range-badge">${formatTimeRange(blk.startHour, blk.duration)}</span>
                  <span>${blk.subCategory}</span>
                </div>
              </div>
            </div>
            <div class="block-controls">
              <select class="mini-select start-select" title="Start Time">
                ${startOptions}
              </select>
              <select class="mini-select dur-select" title="End Time">
                ${endOptions}
              </select>
              <select class="mini-select focus-select" title="Activity">
                ${['Revision', 'PYQs', 'Short Notes', 'Questions', 'Mock', 'Rest/Mock'].map((f) => `<option value="${f}" ${blk.focusType === f ? 'selected' : ''}>${f}</option>`).join('')}
              </select>
              <button class="quick-add-btn del-btn" title="Remove">✕</button>
            </div>
          `;

          card.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('application/json', JSON.stringify({ type: 'move', uid: blk.uid }));
          });

          card.querySelector('input[type="checkbox"]').addEventListener('change', (e) => {
            blk.done = e.target.checked;
            setDayPlan(blocks);
          });

          card.querySelector('.start-select').addEventListener('change', (e) => {
            blk.startHour = parseInt(e.target.value, 10);
            setDayPlan(blocks);
          });

          card.querySelector('.dur-select').addEventListener('change', (e) => {
            blk.duration = parseFloat(e.target.value);
            setDayPlan(blocks);
          });

          card.querySelector('.focus-select').addEventListener('change', (e) => {
            blk.focusType = e.target.value;
            setDayPlan(blocks);
          });

          card.querySelector('.del-btn').addEventListener('click', () => {
            setDayPlan(blocks.filter((x) => x.uid !== blk.uid));
          });

          content.appendChild(card);
        });
      }

      // Drop target handlers
      slot.addEventListener('dragover', (e) => {
        e.preventDefault();
        slot.classList.add('drag-over');
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('drag-over');
        try {
          const data = JSON.parse(e.dataTransfer.getData('application/json'));
          const current = [...getDayPlan()];
          if (data.type === 'bank') {
            current.push({
              uid: 'blk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
              chapterId: data.chapterId,
              title: data.title,
              subject: data.subject,
              subCategory: data.subCategory || data.subject,
              startHour: hour,
              duration: data.duration || 1,
              focusType: data.subject === 'Routine' ? 'Rest/Mock' : 'Revision',
              done: false,
            });
            setDayPlan(current);
          } else if (data.type === 'move') {
            const found = current.find((b) => b.uid === data.uid);
            if (found) {
              found.startHour = hour;
              setDayPlan(current);
            }
          }
        } catch (err) {
          console.error(err);
        }
      });

      slot.appendChild(labelWrap);
      slot.appendChild(content);
      container.appendChild(slot);
    });
  }

  // Date controls
  const dateInput = document.getElementById('plannerDate');
  dateInput.value = currentDate;
  dateInput.addEventListener('change', (e) => {
    currentDate = e.target.value || todayISO();
    renderTimeline();
    loadScratchpad();
  });
  document.getElementById('btnPrevDay').addEventListener('click', () => {
    currentDate = shiftISO(currentDate, -1);
    dateInput.value = currentDate;
    renderTimeline();
    loadScratchpad();
  });
  document.getElementById('btnNextDay').addEventListener('click', () => {
    currentDate = shiftISO(currentDate, 1);
    dateInput.value = currentDate;
    renderTimeline();
    loadScratchpad();
  });
  document.getElementById('btnToday').addEventListener('click', () => {
    currentDate = todayISO();
    dateInput.value = currentDate;
    renderTimeline();
    loadScratchpad();
  });
  function buildSheetPlanForDate(dateStr) {
    const phyChs = chapters.filter((c) => c.subject === 'Physics' && Array.isArray(c.targetDates) && c.targetDates.includes(dateStr));
    const mathChs = chapters.filter((c) => c.subject === 'Maths' && Array.isArray(c.targetDates) && c.targetDates.includes(dateStr));
    let chemChs = chapters.filter((c) => c.subject === 'Chemistry' && Array.isArray(c.targetDates) && c.targetDates.includes(dateStr));

    // If date is after 31 Dec, cycle through OC (3d) -> IOC (3d) -> PC (3d)
    if (chemChs.length === 0) {
      const base = new Date('2026-12-23T00:00:00');
      const cur = new Date(dateStr + 'T00:00:00');
      const dayIdx = Math.max(0, Math.round((cur - base) / (1000 * 60 * 60 * 24))) % 9;
      const cycleDates = [
        '2026-12-23', '2026-12-24', '2026-12-25',
        '2026-12-26', '2026-12-27', '2026-12-28',
        '2026-12-29', '2026-12-30', '2026-12-31',
      ];
      const mappedDate = cycleDates[dayIdx];
      chemChs = chapters.filter((c) => c.subject === 'Chemistry' && Array.isArray(c.targetDates) && c.targetDates.includes(mappedDate));
    }

    const isFullMockPhase = dateStr >= '2027-01-11';

    const blocks = [];

    // 8:00 AM - 12:00 PM: Physics
    if (phyChs.length > 0) {
      let pHr = 8;
      const dur = phyChs.length >= 2 ? 2 : 4;
      phyChs.slice(0, 2).forEach((ch) => {
        blocks.push({
          uid: `sheet_${ch.id}_${dateStr}`,
          chapterId: ch.id,
          title: ch.name,
          subject: 'Physics',
          subCategory: 'Physics',
          startHour: pHr,
          duration: dur,
          focusType: 'Revision',
          done: false,
        });
        pHr += dur;
      });
    } else {
      blocks.push({
        uid: `sheet_phy_pyq_${dateStr}`,
        chapterId: 'routine_pyq',
        title: 'Physics Mixed PYQ Sprint',
        subject: 'Physics',
        subCategory: 'Physics',
        startHour: 8,
        duration: 4,
        focusType: 'PYQs',
        done: false,
      });
    }

    // 12:00 PM - 2:00 PM: Chemistry (OC / IOC / PC)
    if (chemChs.length > 0) {
      const names = chemChs.map((c) => c.name).join(' + ');
      blocks.push({
        uid: `sheet_chem_batch_${dateStr}`,
        chapterId: chemChs[0].id,
        title: `${chemChs[0].subCategory}: ${names}`,
        subject: 'Chemistry',
        subCategory: chemChs[0].subCategory,
        startHour: 12,
        duration: 2,
        focusType: 'Short Notes',
        done: false,
      });
    }

    // 2:00 PM - 3:00 PM: Lunch
    blocks.push({
      uid: `sheet_lunch_${dateStr}`,
      chapterId: 'routine_break',
      title: 'Lunch & Short Recharge',
      subject: 'Routine',
      subCategory: 'Rest',
      startHour: 14,
      duration: 1,
      focusType: 'Rest/Mock',
      done: false,
    });

    // 3:00 PM - 6:00 PM: Mock Test + Analysis
    if (isFullMockPhase) {
      blocks.push({
        uid: `sheet_fullmock_${dateStr}`,
        chapterId: 'routine_mock',
        title: 'Full Length Mock Test (3h)',
        subject: 'Routine',
        subCategory: 'Exam',
        startHour: 15,
        duration: 3,
        focusType: 'Mock',
        done: false,
      });
    } else {
      blocks.push({
        uid: `sheet_chmock_${dateStr}`,
        chapterId: 'routine_ch_mock',
        title: 'Daily Chapter-wise Mock Test',
        subject: 'Routine',
        subCategory: 'Exam',
        startHour: 15,
        duration: 2,
        focusType: 'Mock',
        done: false,
      });
      blocks.push({
        uid: `sheet_ana_${dateStr}`,
        chapterId: 'routine_analysis',
        title: 'Mock Analysis & Mistake Log',
        subject: 'Routine',
        subCategory: 'Exam',
        startHour: 17,
        duration: 1,
        focusType: 'Revision',
        done: false,
      });
    }

    // 6:00 PM - 11:00 PM: Maths + Dinner
    let mathStart = 18;
    if (mathChs.length > 0) {
      const mList = mathChs.slice(0, 2);
      mList.forEach((ch) => {
        if (mathStart === 20) mathStart = 21;
        blocks.push({
          uid: `sheet_${ch.id}_${dateStr}`,
          chapterId: ch.id,
          title: ch.name,
          subject: 'Maths',
          subCategory: 'Maths',
          startHour: mathStart,
          duration: 2,
          focusType: 'Questions',
          done: false,
        });
        mathStart += 2;
      });
    }

    // 8:00 PM - 9:00 PM: Dinner
    blocks.push({
      uid: `sheet_dinner_${dateStr}`,
      chapterId: 'routine_break',
      title: 'Dinner & Walk / Recharge',
      subject: 'Routine',
      subCategory: 'Rest',
      startHour: 20,
      duration: 1,
      focusType: 'Rest/Mock',
      done: false,
    });

    // 11:00 PM - 2:30 AM: Chemistry + PYQs
    blocks.push({
      uid: `sheet_late_rev_${dateStr}`,
      chapterId: 'routine_ncert',
      title: 'Chem Reactions & NCERT Revision',
      subject: 'Chemistry',
      subCategory: 'Chemistry',
      startHour: 23,
      duration: 2,
      focusType: 'Revision',
      done: false,
    });
    blocks.push({
      uid: `sheet_night_pyq_${dateStr}`,
      chapterId: 'routine_pyq',
      title: 'PCM PYQs & Formula Recall',
      subject: 'Routine',
      subCategory: 'Practice',
      startHour: 1,
      duration: 1.5,
      focusType: 'PYQs',
      done: false,
    });

    return blocks;
  }

  document.getElementById('btnLoadSheetDay').addEventListener('click', () => {
    const plan = buildSheetPlanForDate(currentDate);
    setDayPlan(plan);
    toast(`Loaded sheet targets for ${currentDate}!`);
  });

  document.getElementById('btnClearDay').addEventListener('click', () => {
    if (confirm(`Clear all planned blocks for ${currentDate}?`)) {
      setDayPlan([]);
    }
  });

  // Bank Filters
  document.querySelectorAll('#bankSubjectFilters .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#bankSubjectFilters .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      bankSubjectFilter = btn.dataset.sub;
      renderBank();
    });
  });
  document.querySelectorAll('#bankRatingFilters .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#bankRatingFilters .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      bankRatingFilter = btn.dataset.rating;
      renderBank();
    });
  });
  document.getElementById('bankSearch').addEventListener('input', (e) => {
    bankQuery = e.target.value.trim();
    renderBank();
  });

  // ==================== SUBJECT CHAPTERS MASTERY ====================
  function renderMastery() {
    const activeSubject = masterySubjectFilter; // 'Physics' | 'Chemistry' | 'Maths'
    const subjectChapters = chapters.filter((c) => c.subject === activeSubject);

    let best = 0, good = 0, poor = 0;
    subjectChapters.forEach((c) => {
      const r = getMastery(c.id).rating;
      if (r === 'best') best++;
      else if (r === 'good') good++;
      else if (r === 'poor') poor++;
    });

    const titleEl = document.getElementById('masterySubjectTitle');
    const totalEl = document.getElementById('statSubjectTotal');
    const subEl = document.getElementById('statSubjectSub');
    const chemFiltersEl = document.getElementById('masteryChemFilters');
    if (titleEl) titleEl.textContent = `${activeSubject} Chapters`;
    if (totalEl) totalEl.textContent = subjectChapters.length;
    if (subEl) {
      subEl.textContent = activeSubject === 'Physics'
        ? '23, 25 Dec – 15 Jan Schedule'
        : activeSubject === 'Chemistry'
          ? 'OC: 3d/ch (to 19 Jan) • IOC: 3d/ch • PC: 2d/ch'
          : '23, 25 Dec – 11 Jan Schedule';
    }
    if (chemFiltersEl) {
      chemFiltersEl.classList.toggle('hidden', activeSubject !== 'Chemistry');
    }

    document.getElementById('statBest').textContent = best;
    document.getElementById('statGood').textContent = good;
    document.getElementById('statPoor').textContent = poor;

    const filtered = subjectChapters.filter((c) => {
      if (activeSubject === 'Chemistry' && masteryChemSubFilter !== 'Chemistry') {
        if (c.subCategory !== masteryChemSubFilter) return false;
      }
      const m = getMastery(c.id);
      if (masteryRatingFilter !== 'All' && m.rating !== masteryRatingFilter) return false;
      if (masteryQuery) {
        const q = masteryQuery.toLowerCase();
        if (!c.name.toLowerCase().includes(q) && !c.subCategory.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const container = document.getElementById('masteryGrid');
    container.className = 'mastery-sections';
    container.innerHTML = '';

    const sectionDefs = activeSubject === 'Physics'
      ? [{ key: 'Physics', title: 'Physics (29 Chapters • 23, 25 Dec – 15 Jan)', match: () => true }]
      : activeSubject === 'Maths'
        ? [{ key: 'Maths', title: 'Mathematics (28 Chapters • 23, 25 Dec – 11 Jan)', match: () => true }]
        : [
            { key: 'Organic', title: 'Organic Chemistry (9 Chapters • 3 Days / Chapter: 23, 25 Dec – 19 Jan)', match: (c) => c.subCategory === 'Organic' },
            { key: 'Inorganic', title: 'Inorganic Chemistry (6 Chapters • 3 Days / Chapter: 23, 25 Dec – 10 Jan)', match: (c) => c.subCategory === 'Inorganic' },
            { key: 'Physical', title: 'Physical Chemistry (9 Chapters • 2 Days / Chapter: 23, 25 Dec – 10 Jan)', match: (c) => c.subCategory === 'Physical' },
          ];

    sectionDefs.forEach((sec) => {
      const secItems = filtered.filter(sec.match);
      if (secItems.length === 0) return;

      const secBlock = document.createElement('div');
      secBlock.className = 'section-block';
      secBlock.innerHTML = `
        <div class="section-header">
          <h3>${sec.title}</h3>
          <span class="badge">${secItems.length} chapters</span>
        </div>
        <div class="mastery-grid"></div>
      `;
      const grid = secBlock.querySelector('.mastery-grid');

      secItems.forEach((c) => {
        const m = getMastery(c.id);
        const card = document.createElement('div');
        card.className = 'mastery-card';
        card.innerHTML = `
          <div class="mastery-head">
            <div>
              <div style="font-weight:800; font-size:14.5px; letter-spacing:-0.15px;">${c.num}. ${c.name}</div>
              <span class="sub-pill ${subjectClass(c.subject)}">${c.subCategory}</span>
              ${c.targetLabel ? `<span class="badge" style="margin-left:4px;">Target: ${c.targetLabel}</span>` : ''}
            </div>
            <button class="quick-add-btn add-plan-btn" title="Send to 24h Planner">+ Plan</button>
          </div>
          <div class="rating-pills">
            <button class="rate-btn poor ${m.rating === 'poor' ? 'active' : ''}" data-rate="poor">Poor</button>
            <button class="rate-btn good ${m.rating === 'good' ? 'active' : ''}" data-rate="good">Good</button>
            <button class="rate-btn best ${m.rating === 'best' ? 'active' : ''}" data-rate="best">Best</button>
          </div>
          <div class="checks-row">
            <label class="check-item"><input type="checkbox" data-chk="qp" ${m.qp ? 'checked' : ''} /> Question Practice</label>
            <label class="check-item"><input type="checkbox" data-chk="pyq" ${m.pyq ? 'checked' : ''} /> PYQs Practice</label>
            <label class="check-item"><input type="checkbox" data-chk="sn" ${m.sn ? 'checked' : ''} /> Short Notes</label>
            <label class="check-item"><input type="checkbox" data-chk="mock" ${m.mock ? 'checked' : ''} /> Mocks</label>
          </div>
        `;

        card.querySelectorAll('.rate-btn').forEach((rb) => {
          rb.addEventListener('click', () => {
            const cur = getMastery(c.id);
            const nextRating = cur.rating === rb.dataset.rate ? 'none' : rb.dataset.rate;
            state.mastery[c.id] = { ...cur, rating: nextRating };
            persist();
            renderMastery();
            renderBank();
          });
        });

        card.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.addEventListener('change', () => {
            const cur = getMastery(c.id);
            state.mastery[c.id] = { ...cur, [cb.dataset.chk]: cb.checked };
            persist();
          });
        });

        card.querySelector('.add-plan-btn').addEventListener('click', () => {
          addBlockToNextFreeHour({
            chapterId: c.id,
            title: c.name,
            subject: c.subject,
            subCategory: c.subCategory,
            duration: 1.5,
          });
        });

        grid.appendChild(card);
      });

      container.appendChild(secBlock);
    });
  }

  document.querySelectorAll('#masteryChemFilters .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#masteryChemFilters .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      masteryChemSubFilter = btn.dataset.sub;
      renderMastery();
    });
  });
  document.querySelectorAll('#masteryRatingFilters .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#masteryRatingFilters .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      masteryRatingFilter = btn.dataset.rating;
      renderMastery();
    });
  });
  document.getElementById('masterySearch').addEventListener('input', (e) => {
    masteryQuery = e.target.value.trim();
    renderMastery();
  });

  // ==================== LINKS & PDFs HUB ====================
  function renderLinks() {
    const list = document.getElementById('linksList');
    const items = state.links.filter((l) => resourceSubjectFilter === 'All' || l.subject === resourceSubjectFilter);
    list.innerHTML = '';

    if (items.length === 0) {
      list.innerHTML = '<p class="muted">No links added for this subject yet.</p>';
      return;
    }

    items.forEach((lnk) => {
      const div = document.createElement('div');
      div.className = 'resource-item';
      div.innerHTML = `
        <div class="resource-info">
          <span class="sub-pill ${subjectClass(lnk.subject)}">${lnk.subject}</span>
          <a href="${lnk.url}" target="_blank" rel="noopener noreferrer">${lnk.title} ↗</a>
          ${lnk.note ? `<div class="muted">${lnk.note}</div>` : ''}
        </div>
        <button class="quick-add-btn del-lnk">✕</button>
      `;
      div.querySelector('.del-lnk').addEventListener('click', () => {
        state.links = state.links.filter((x) => x.id !== lnk.id);
        persist();
        renderLinks();
      });
      list.appendChild(div);
    });
  }

  document.getElementById('addLinkForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const subject = document.getElementById('linkSubject').value;
    const title = document.getElementById('linkTitle').value.trim();
    const url = document.getElementById('linkUrl').value.trim();
    const note = document.getElementById('linkNote').value.trim();
    if (!title || !url) return;

    state.links.unshift({
      id: 'lnk_' + Date.now(),
      subject,
      title,
      url,
      note,
    });
    persist();
    e.target.reset();
    renderLinks();
    toast('Study link saved!');
  });

  document.querySelectorAll('#resourceSubjectFilters .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#resourceSubjectFilters .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      resourceSubjectFilter = btn.dataset.sub;
      renderLinks();
      renderPDFs();
    });
  });

  async function handlePDFFiles(files) {
    const subject = document.getElementById('pdfSubject').value;
    const chapterTag = document.getElementById('pdfChapterTag').value.trim();

    for (const file of files) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        toast(`Skipped ${file.name} (not a PDF)`);
        continue;
      }
      const buf = await file.arrayBuffer();
      await DB.savePDF({
        id: 'pdf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name: file.name,
        size: file.size,
        subject,
        chapterTag,
        addedAt: new Date().toISOString(),
        data: buf,
      });
      toast(`Uploaded ${file.name}`);
    }
    renderPDFs();
  }

  async function renderPDFs() {
    const all = await DB.listPDFs();
    document.getElementById('pdfCountBadge').textContent = `${all.length} PDFs`;
    const filtered = all.filter((p) => resourceSubjectFilter === 'All' || p.subject === resourceSubjectFilter);
    const list = document.getElementById('pdfList');
    list.innerHTML = '';

    if (filtered.length === 0) {
      list.innerHTML = '<p class="muted">No PDFs uploaded yet. Upload notes, formula sheets, or PYQ PDFs above.</p>';
      return;
    }

    filtered.forEach((pdf) => {
      const mb = (pdf.size / (1024 * 1024)).toFixed(2);
      const div = document.createElement('div');
      div.className = 'resource-item';
      div.innerHTML = `
        <div class="resource-info">
          <span class="sub-pill ${subjectClass(pdf.subject)}">${pdf.subject}</span>
          <strong>${pdf.name}</strong>
          <div class="muted">${mb} MB ${pdf.chapterTag ? '• ' + pdf.chapterTag : ''}</div>
        </div>
        <div style="display:flex; gap:6px;">
          <button class="quick-add-btn open-pdf">👁️ View</button>
          <button class="quick-add-btn del-pdf">✕</button>
        </div>
      `;

      div.querySelector('.open-pdf').addEventListener('click', async () => {
        const rec = await DB.getPDF(pdf.id);
        if (!rec) return;
        const blob = new Blob([rec.data], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        document.getElementById('pdfModalTitle').textContent = rec.name;
        document.getElementById('pdfFrame').src = url;
        document.getElementById('pdfModal').classList.remove('hidden');
      });

      div.querySelector('.del-pdf').addEventListener('click', async () => {
        await DB.deletePDF(pdf.id);
        renderPDFs();
        toast('PDF removed');
      });

      list.appendChild(div);
    });
  }

  document.getElementById('pdfFileInput').addEventListener('change', (e) => {
    if (e.target.files.length) handlePDFFiles(e.target.files);
    e.target.value = '';
  });

  const pdfDropZone = document.getElementById('pdfDropZone');
  pdfDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    pdfDropZone.classList.add('drag-over');
  });
  pdfDropZone.addEventListener('dragleave', () => pdfDropZone.classList.remove('drag-over'));
  pdfDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    pdfDropZone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) handlePDFFiles(e.dataTransfer.files);
  });

  document.getElementById('btnClosePdfModal').addEventListener('click', () => {
    document.getElementById('pdfModal').classList.add('hidden');
    document.getElementById('pdfFrame').src = 'about:blank';
  });

  // ==================== AI AUTO-GENERATOR & LIVE BRIDGE ====================
  const aiModal = document.getElementById('aiModal');
  document.getElementById('btnOpenAiModal').addEventListener('click', () => aiModal.classList.remove('hidden'));
  document.getElementById('btnCloseAiModal').addEventListener('click', () => aiModal.classList.add('hidden'));
  document.getElementById('btnCancelAiModal').addEventListener('click', () => aiModal.classList.add('hidden'));

  document.getElementById('btnGenerateAiPlan').addEventListener('click', () => {
    const strategy = document.getElementById('aiStrategy').value;
    const wakeHour = parseInt(document.getElementById('aiWakeHour').value, 10);
    const studyHours = parseInt(document.getElementById('aiStudyHours').value, 10);
    const includeMock = document.getElementById('aiIncludeMock').value === 'yes';

    const generated = generateSmart24hPlan(strategy, wakeHour, studyHours, includeMock);
    setDayPlan(generated);
    aiModal.classList.add('hidden');
    toast(`AI generated a ${studyHours}h revision plan for ${currentDate}!`);
  });

  function generateSmart24hPlan(strategy, wakeHour, studyHours, includeMock) {
    const blocks = [];

    // Rank chapters by strategy
    let pool = [...chapters];
    const score = (c) => {
      const m = getMastery(c.id);
      let s = 0;
      if (strategy === 'weak_first') {
        s += m.rating === 'poor' ? 100 : m.rating === 'none' ? 60 : m.rating === 'good' ? 30 : 5;
      } else if (strategy === 'physics_heavy') {
        s += c.subject === 'Physics' ? 100 : 20;
      } else if (strategy === 'chemistry_heavy') {
        s += c.subject === 'Chemistry' ? 100 : 20;
      } else if (strategy === 'maths_heavy') {
        s += c.subject === 'Maths' ? 100 : 20;
      } else {
        s += m.rating === 'poor' ? 40 : 20;
      }
      if (!m.pyq) s += 10;
      return s + Math.random() * 5;
    };
    pool.sort((a, b) => score(b) - score(a));

    let remainingStudy = studyHours;
    const usedHours = new Set();

    if (includeMock && remainingStudy >= 4) {
      blocks.push({
        uid: 'blk_mock_' + Date.now(),
        chapterId: 'routine_mock',
        title: 'Full Mock Test (3h)',
        subject: 'Routine',
        subCategory: 'Exam',
        startHour: 15,
        duration: 3,
        focusType: 'Mock',
        done: false,
      });
      blocks.push({
        uid: 'blk_ana_' + Date.now(),
        chapterId: 'routine_analysis',
        title: 'Mock Analysis & Mistake Log',
        subject: 'Routine',
        subCategory: 'Exam',
        startHour: 18,
        duration: 1,
        focusType: 'Revision',
        done: false,
      });
      [15, 16, 17, 18].forEach((h) => usedHours.add(h));
      remainingStudy -= 4;
    }

    let idx = 0;
    const startIdx = Math.max(0, TIMELINE_HOURS.indexOf(wakeHour));
    for (let i = startIdx; i < TIMELINE_HOURS.length && remainingStudy > 0; i++) {
      const h = TIMELINE_HOURS[i];
      if (usedHours.has(h)) continue;
      if (h === 14 || h === 20) continue; // Lunch / dinner gaps

      const ch = pool[idx % pool.length];
      idx++;
      const dur = h === 1 ? 1.5 : (remainingStudy >= 2 ? 2 : 1);
      blocks.push({
        uid: 'blk_ai_' + Date.now() + '_' + idx,
        chapterId: ch.id,
        title: ch.name,
        subject: ch.subject,
        subCategory: ch.subCategory,
        startHour: h,
        duration: dur,
        focusType: getMastery(ch.id).pyq ? 'Revision' : 'PYQs',
        done: false,
      });
      usedHours.add(h);
      if (dur >= 2 && i + 1 < TIMELINE_HOURS.length) usedHours.add(TIMELINE_HOURS[i + 1]);
      remainingStudy -= dur;
    }

    return blocks;
  }

  async function pollAiBridge(manual = false) {
    try {
      const res = await fetch('/api/ai-control', { cache: 'no-store' });
      if (!res.ok) throw new Error('Bridge offline');
      const data = await res.json();
      document.getElementById('aiDot').classList.remove('offline');
      const aiLabel = document.getElementById('aiSyncLabel');
      if (aiLabel) aiLabel.textContent = 'AI Bridge Live';

      if (data.updatedAt && data.updatedAt !== state.aiLastSyncedAt) {
        let applied = false;
        if (data.plan && Array.isArray(data.plan.blocks)) {
          const targetDate = data.plan.date || currentDate;
          state.plansByDate[targetDate] = data.plan.blocks.map((b, i) => ({
            uid: b.uid || 'ai_' + Date.now() + '_' + i,
            chapterId: b.chapterId || 'custom',
            title: b.title,
            subject: b.subject || 'Physics',
            subCategory: b.subCategory || b.subject || 'Physics',
            startHour: Number(b.startHour ?? 6),
            duration: Number(b.duration ?? 1),
            focusType: b.focusType || 'Revision',
            done: Boolean(b.done),
          }));
          if (targetDate === currentDate) renderTimeline();
          applied = true;
        }
        if (Array.isArray(data.links) && data.links.length > 0) {
          data.links.forEach((lnk) => {
            if (!state.links.some((existing) => existing.url === lnk.url && existing.title === lnk.title)) {
              state.links.unshift({
                id: 'lnk_ai_' + Date.now() + Math.random().toString(36).slice(2, 5),
                subject: lnk.subject || 'General',
                title: lnk.title,
                url: lnk.url,
                note: lnk.note || 'Added by AI',
              });
            }
          });
          renderLinks();
          applied = true;
        }
        state.aiLastSyncedAt = data.updatedAt;
        persist();
        if (applied) toast('✨ AI Assistant updated your 24h Plan / Links!');
      } else if (manual) {
        toast('AI Bridge connected — already up to date.');
      }
    } catch {
      document.getElementById('aiDot').classList.add('offline');
      const aiLabel = document.getElementById('aiSyncLabel');
      if (aiLabel) aiLabel.textContent = 'Offline Mode';
      if (manual) toast('Running in standalone localStorage mode.');
    }
  }

  document.getElementById('btnAiSync').addEventListener('click', () => pollAiBridge(true));
  setInterval(() => pollAiBridge(false), 3000);

  // ==================== POMODORO, SCRATCHPAD & BACKUP ====================
  function populatePomoChapters() {
    const sel = document.getElementById('pomoChapterSelect');
    chapters.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `[${c.subject}] ${c.num}. ${c.name}`;
      sel.appendChild(opt);
    });
  }

  function updatePomoDisplay() {
    const m = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0');
    const s = String(pomoSecondsLeft % 60).padStart(2, '0');
    document.getElementById('pomoClock').textContent = `${m}:${s}`;
    const today = todayISO();
    if (state.pomodoroStats.lastDate !== today) {
      state.pomodoroStats = { totalMinutesToday: 0, sessionsToday: 0, lastDate: today };
    }
    document.getElementById('pomoTodayBadge').textContent = `${state.pomodoroStats.totalMinutesToday}m today`;
  }

  function playBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 587.33;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {}
  }

  document.querySelectorAll('.pomo-presets .chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearInterval(pomoTimer);
      pomoTimer = null;
      document.querySelectorAll('.pomo-presets .chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      pomoBaseMinutes = parseInt(btn.dataset.mins, 10);
      pomoSecondsLeft = pomoBaseMinutes * 60;
      updatePomoDisplay();
    });
  });

  document.getElementById('btnPomoStart').addEventListener('click', () => {
    if (pomoTimer) return;
    pomoTimer = setInterval(() => {
      if (pomoSecondsLeft > 0) {
        pomoSecondsLeft--;
        updatePomoDisplay();
      } else {
        clearInterval(pomoTimer);
        pomoTimer = null;
        playBeep();
        state.pomodoroStats.totalMinutesToday += pomoBaseMinutes;
        state.pomodoroStats.sessionsToday += 1;
        state.pomodoroStats.lastDate = todayISO();
        persist();
        updatePomoDisplay();
        toast(`Focus session (${pomoBaseMinutes}m) complete!`);
      }
    }, 1000);
  });

  document.getElementById('btnPomoPause').addEventListener('click', () => {
    clearInterval(pomoTimer);
    pomoTimer = null;
  });

  document.getElementById('btnPomoReset').addEventListener('click', () => {
    clearInterval(pomoTimer);
    pomoTimer = null;
    pomoSecondsLeft = pomoBaseMinutes * 60;
    updatePomoDisplay();
  });

  function loadScratchpad() {
    document.getElementById('scratchpadDateLabel').textContent = currentDate;
    document.getElementById('scratchpadText').value = state.scratchpad[currentDate] || '';
  }

  document.getElementById('scratchpadText').addEventListener('input', (e) => {
    state.scratchpad[currentDate] = e.target.value;
    persist();
  });

  document.getElementById('btnExportJson').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `edparth-backup-${todayISO()}.json`;
    a.click();
  });

  document.getElementById('importJsonInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      state = { ...state, ...parsed };
      persist();
      initUI();
      toast('Backup restored successfully!');
    } catch {
      toast('Invalid JSON backup file');
    }
    e.target.value = '';
  });

  function initUI() {
    applyTheme();
    updateLiveClock();
    renderCountdown();
    renderBank();
    renderTimeline();
    renderMastery();
    renderLinks();
    renderPDFs();
    populatePomoChapters();
    updatePomoDisplay();
    loadScratchpad();
    pollAiBridge(false);
  }

  setInterval(updateLiveClock, 1000);
  initUI();
})();
