'use strict';

const data = window.ManiCycleData;
const find = id => document.getElementById(id);

function populateLiberoPicker(picker, tasks) {
  const suites = [
    {label: 'LIBERO-90', prefix: 'L'},
    {label: 'LIBERO-Spatial', prefix: 'S'}
  ];
  for (const suite of suites) {
    const group = document.createElement('optgroup');
    group.label = suite.label;
    for (const task of tasks.filter(item => item.id.startsWith(suite.prefix))) {
      group.append(new Option(task.label ? task.id + ' · ' + task.label : task.id, task.id));
    }
    if (group.children.length) picker.append(group);
  }
}

function setupReplays(replays, tasks) {
  const videos = [find('before-video'), find('after-video')];
  const [before, after] = videos;
  const tabs = find('replay-tabs');
  const picker = find('replay-task');
  const start = find('replay-start');
  const playButton = find('play-toggle');
  const jump = find('jump-moment');
  const loop = find('loop-moment');
  const stage = find('replay-stage');
  const wipe = find('wipe-range');
  const views = document.querySelectorAll('[data-view]');
  const rate = find('replay-rate');
  const range = find('replay-time');
  const scrubber = range.parentElement;
  const time = find('time-code');
  const status = find('replay-status');
  const source = find('replay-source');
  const details = find('replay-details');
  let chosen = replays[0];
  let generation = 0;
  let playing = false;
  let ready = false;
  let duration = 0;
  let frame = 0;
  let looping = false;
  let openAtMoment = false;

  function setLoop(enabled) {
    looping = enabled;
    loop.setAttribute('aria-pressed', String(enabled));
  }

  function reveal() {
    stage.style.setProperty('--split', wipe.value + '%');
    wipe.setAttribute('aria-valuetext', wipe.value + '% before, ' + (100 - wipe.value) + '% after');
  }

  function setView(mode) {
    const overlay = mode === 'wipe';
    stage.classList.toggle('wipe', overlay);
    find('wipe-control').hidden = !overlay;
    views.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === mode)));
    if (overlay) {
      start.hidden = true;
      if (ready && !playing && before.currentTime === 0) seek(chosen.moment);
    }
  }

  views.forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
  wipe.addEventListener('input', reveal);

  function clock(seconds) {
    const cs = Math.max(0, Math.floor(seconds * 100 + 0.001));
    return Math.floor(cs / 6000) + ':' + String(Math.floor(cs / 100) % 60).padStart(2, '0') + '.' + String(cs % 100).padStart(2, '0');
  }

  function updateClock(seconds) {
    range.value = Math.min(seconds, duration);
    range.setAttribute('aria-valuetext', clock(seconds) + ' of ' + clock(duration));
    time.textContent = clock(seconds) + ' / ' + clock(duration);
  }

  function updateControls() {
    start.disabled = !ready;
    playButton.disabled = !ready;
    range.disabled = !ready;
    jump.disabled = !ready;
    loop.disabled = !ready;
    scrubber.toggleAttribute('data-ready', ready);
    playButton.toggleAttribute('data-playing', playing);
    playButton.lastElementChild.textContent = playing ? 'Pause' : 'Play';
  }

  function pause() {
    generation++;
    playing = false;
    videos.forEach(video => video.pause());
    cancelAnimationFrame(frame);
    updateControls();
  }

  function syncClock() {
    if (!playing) return;
    if (looping && before.currentTime >= chosen.moment + 1) {
      seek(chosen.moment - 1);
    }
    if (before.currentTime >= duration || before.ended || after.ended) {
      pause();
      updateClock(duration);
      return;
    }
    if (!after.seeking && Math.abs(before.currentTime - after.currentTime) > 0.10) {
      after.currentTime = before.currentTime;
    }
    updateClock(before.currentTime);
    frame = requestAnimationFrame(syncClock);
  }

  document.addEventListener('play', event => {
    if (!(event.target instanceof HTMLVideoElement) || event.target.matches('[data-preview]')) return;
    if (!videos.includes(event.target) && playing) pause();
    const pair = event.target.closest('#hardware-pair');
    document.querySelectorAll('video').forEach(other => {
      if (pair?.contains(other) || other.matches('[data-preview]')) return;
      if (other !== event.target && !videos.includes(other) && !other.paused) other.pause();
    });
  }, true);
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && looping && playing) pause();
  }).observe(stage);

  function seek(seconds) {
    if (!ready) return;
    start.hidden = true;
    const target = Math.max(0, Math.min(seconds, duration));
    videos.forEach(video => { video.currentTime = target; });
    updateClock(target);
  }

  function select(replay, atMoment = false) {
    ready = false;
    pause();
    chosen = replay;
    duration = 0;
    setLoop(false);
    wipe.value = '50';
    reveal();
    openAtMoment = atMoment || stage.classList.contains('wipe');
    start.hidden = openAtMoment;
    picker.value = replay.task;
    tabs.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.replay === replay.id));
    });
    find('replay-method').textContent = replay.task + ' · ' + replay.method;
    find('before-round').textContent = replay.beforeRound;
    find('after-round').textContent = replay.afterRound;
    find('replay-title').textContent = replay.title;
    find('replay-scores').textContent = 'See ' + replay.task + ' results';
    const step = find('replay-step');
    const isWsp = replay.method === 'WSP';
    const isDagger = replay.method.startsWith('DAgger');
    step.dataset.step = isWsp ? 'method-wsp' : isDagger ? 'method-dagger' : 'method-diagnose';
    step.textContent = isWsp ? 'How WSP edits weights' : isDagger ? 'How DAgger-style correction works' : 'How the agent chooses a repair';
    find('clue').hidden = replay.task !== 'L37';
    find('replay-story').textContent = replay.story;
    find('replay-mechanism').textContent = replay.mechanism || '';
    details.hidden = !replay.mechanism;
    details.open = false;
    source.hidden = !replay.panel;
    source.textContent = replay.panel
      ? replay.panel + ' · Start ' + replay.seed + (replay.context ? '. ' + replay.context : '')
      : '';
    status.textContent = 'Loading replay…';
    updateClock(0);
    videos.forEach((video, i) => {
      const arm = i === 0 ? 'before' : 'after';
      const path = 'assets/media/' + replay.id + '-' + arm;
      video.poster = path + '.jpg';
      video.src = path + '.mp4';
      video.load();
    });
    updateControls();
  }

  function metadata() {
    if (ready) return;
    ready = videos.every(video => video.readyState >= 1 && Number.isFinite(video.duration));
    if (!ready) return;
    duration = Math.min(before.duration, after.duration);
    range.max = duration;
    scrubber.style.setProperty('--moment', 100 * Math.min(chosen.moment, duration) / duration + '%');
    jump.title = 'Jump to ' + clock(chosen.moment);
    videos.forEach(video => { video.playbackRate = Number(rate.value); });
    if (openAtMoment || stage.classList.contains('wipe')) seek(chosen.moment);
    else updateClock(0);
    status.textContent = '';
    updateControls();
  }

  replays.filter(replay => replay.featured).forEach(replay => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.replay = replay.id;
    button.textContent = replay.label;
    button.addEventListener('click', () => { if (chosen !== replay) select(replay); });
    tabs.append(button);
  });
  populateLiberoPicker(picker, tasks.filter(task => replays.some(replay => replay.task === task.id)));
  picker.addEventListener('change', () => {
    const replay = replays.find(item => item.task === picker.value);
    if (replay && replay !== chosen) select(replay);
  });
  videos.forEach(video => {
    video.addEventListener('loadedmetadata', metadata);
    video.addEventListener('error', () => {
      ready = false;
      pause();
      status.textContent = 'This replay file could not be opened.';
    });
  });
  start.addEventListener('click', () => {
    playButton.focus({preventScroll: true});
    playButton.click();
  });
  playButton.addEventListener('click', async () => {
    if (!ready) return;
    if (playing) {
      pause();
      return;
    }
    if (before.currentTime >= duration - 0.06) seek(0);
    const attempt = ++generation;
    playing = true;
    start.hidden = true;
    status.textContent = '';
    updateControls();
    try {
      await Promise.all(videos.map(video => video.play()));
      if (attempt === generation && playing) syncClock();
    } catch {
      if (attempt !== generation || !playing) return;
      pause();
      status.textContent = 'Playback did not start. Press Play to try again.';
    }
  });
  range.addEventListener('input', () => {
    setLoop(false);
    seek(Number(range.value));
  });
  loop.addEventListener('click', () => {
    setLoop(!looping);
    if (looping) {
      seek(chosen.moment - 1);
      if (!playing) playButton.click();
    }
  });
  jump.addEventListener('click', () => { pause(); seek(chosen.moment); });
  rate.addEventListener('change', () => {
    videos.forEach(video => { video.playbackRate = Number(rate.value); });
  });
  select(chosen);
  find('replay-scores').addEventListener('click', () => {
    pause();
    const target = find('libero-task');
    target.value = chosen.task;
    target.dispatchEvent(new Event('change'));
  });
  find('replay-step').addEventListener('click', pause);
  document.querySelectorAll('[data-example]').forEach(link => {
    link.addEventListener('click', () => {
      const replay = replays.find(item => item.task === link.dataset.example);
      if (replay) select(replay, true);
    });
  });
  return replay => {
    select(replay);
  };
}

function videoFor(media, label, onError) {
  const video = document.createElement('video');
  video.controls = true;
  video.playsInline = true;
  video.preload = media.src.includes('physical/') ? 'none' : 'metadata';
  video.setAttribute('aria-label', label);
  if (media.poster) video.poster = media.poster;
  video.addEventListener('error', onError, {once: true});
  video.src = media.src;
  return video;
}

function showMedia(stage, media, title, pending) {
  stage.querySelector('video')?.pause();
  const placeholder = message => {
    const empty = document.createElement('div');
    const name = document.createElement('strong');
    const note = document.createElement('span');
    empty.className = 'media-empty';
    name.textContent = title;
    note.textContent = message;
    empty.append(name, note);
    stage.replaceChildren(empty);
  };
  if (media.src) {
    const video = videoFor(media, title, () => {
      if (stage.contains(video)) placeholder('Video could not be opened');
    });
    stage.replaceChildren(video);
    return video;
  }
  placeholder(pending);
  return null;
}

function clipTime(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function playClipFrom(video, seconds) {
  video.currentTime = seconds;
  video.play().catch(() => {});
}

function setupFeaturedDemos(hardwareDemos, pairs, selectPair) {
  const tasks = hardwareDemos.filter(task => task.featured && task.src && task.poster);
  if (!tasks.length) return;

  const stage = find('demo-video');
  const selection = find('demo-selection');
  const choices = find('demo-choices');
  const launch = find('demo-start');
  const scenes = find('demo-scenes');
  let activeTask;

  function selectTask(task) {
    const currentVideo = stage.querySelector('video');
    if (activeTask === task && currentVideo) return currentVideo;
    activeTask = task;
    selection.textContent = task.label;
    document.querySelector('.scene-label').textContent = 'Real robot · ' + task.label;
    find('demo-goal').textContent = task.goal;
    const details = find('demo-details');
    const pairIndex = pairs.findIndex(pair => pair.task === task.id);
    details.hidden = pairIndex < 0 && task.id !== 'so101';
    details.href = pairIndex < 0 ? '#run-recording' : '#hardware-demos';
    details.textContent = pairIndex < 0 ? 'Results & deployment log' : 'Compare ACT & WSP';
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(tasks[index] === task));
    });
    const video = showMedia(stage, task, task.label);
    video.controls = false;
    launch.hidden = false;
    launch.setAttribute('aria-label', 'Play ' + task.label + ' from the key moment');
    video.addEventListener('play', () => {
      if (!stage.contains(video)) return;
      launch.hidden = true;
      video.controls = true;
      choices.classList.add('is-playing');
    });
    video.addEventListener('pause', () => {
      if (stage.contains(video)) choices.classList.remove('is-playing');
    });
    video.addEventListener('error', () => {
      if (task === activeTask) launch.hidden = true;
    });
    const moments = task.moments || [];
    scenes.replaceChildren(...moments.map(({at, label}) => {
      const button = document.createElement('button');
      button.type = 'button';
      const time = document.createElement('span');
      time.textContent = clipTime(at);
      button.append(time, label);
      button.addEventListener('click', () => playClipFrom(video, at));
      return button;
    }));
    video.addEventListener('timeupdate', () => {
      if (!stage.contains(video)) return;
      const index = moments.findLastIndex(moment => video.currentTime >= moment.at);
      Array.from(scenes.children).forEach((button, i) => {
        button.classList.toggle('current', i === index);
      });
    });
    return video;
  }

  launch.addEventListener('click', () => {
    playClipFrom(selectTask(activeTask), activeTask.moments?.[0]?.at ?? 0);
  });

  const panel = find('focus-demo');
  function openTask(task, at) {
    panel.hidden = false;
    playClipFrom(selectTask(task), at);
    panel.scrollIntoView({block: 'start', behavior: 'instant'});
    find('back-tasks').focus({preventScroll: true});
  }
  find('back-tasks').addEventListener('click', () => {
    stage.querySelector('video')?.pause();
    panel.hidden = true;
    choices.scrollIntoView({block: 'center'});
    buttons[tasks.indexOf(activeTask)].focus({preventScroll: true});
  });
  function tile(id, label, tag, description, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'task-tile';
    button.setAttribute('aria-label',description);
    const clip = document.createElement('video');
    clip.loop = clip.muted = clip.playsInline = true;
    clip.preload = 'none';
    clip.setAttribute('aria-hidden','true');
    clip.dataset.preview = '';
    clip.poster = 'assets/showcase/' + id + '.jpg';
    clip.src = 'assets/showcase/' + id + '.mp4';
    const caption = document.createElement('strong');
    caption.textContent = label;
    const badge = document.createElement('small');
    badge.textContent = tag;
    caption.append(badge);
    button.append(clip, caption);
    button.addEventListener('click', action);
    choices.append(button);
    return button;
  }
  const buttons = tasks.map(task => {
    const label = task.id === 'so101' ? 'Coin deposit' : task.label.replace(' and reset','');
    const at = task.moments[0].at;
    const button = tile(task.id, label, task.setup.replace(' grippers','').replace(' gripper','').replace('LeRobot','SO-101'),
      task.label + ' · ' + task.setup + ' · Play from ' + clipTime(at), () => openTask(task,at));
    button.classList.add('demo-tile');
    return button;
  });
  pairs.forEach((pair,i) => tile(pair.name+'-wsp', i ? 'Bowl comparison' : 'Cup comparison',
    'ACT / WSP', 'Compare initial and edited ACT · ' + pair.label, () => {
      selectPair(i);
      find('pair-key').click();
      find('hardware-demos').scrollIntoView({block:'start',behavior:'instant'});
    }));
  find('demo-details').addEventListener('click', () => {
    const index = pairs.findIndex(pair => pair.task === activeTask.id);
    if (index >= 0) selectPair(index);
    stage.querySelector('video')?.pause();
  });
  document.querySelectorAll('[data-demo]').forEach(link => {
    const task = tasks.find(item => item.id === link.dataset.demo);
    link.hidden = !task;
    link.addEventListener('click', event => {
      event.preventDefault();
      openTask(task, task.id === 'so101' ? 0 : task.moments.at(-1).at);
    });
  });
}

function choiceButtons(group, items, onSelect) {
  return items.map((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.textContent = item.label;
    if (item.setup) {
      const setup = document.createElement('span');
      setup.textContent = item.setup;
      button.append(setup);
    }
    button.addEventListener('click', () => onSelect(index));
    group.append(button);
    return button;
  });
}

function setupFilm(film) {
  if (!film.src) return;
  const modal = find('demo-project-film');
  const launch = find('watch-film');
  const scenes = film.scenes || [];
  const strip = find('film-scenes');
  const timeline = find('film-timeline');
  const clock = find('film-clock');
  const endAt = i => scenes[i + 1]?.at ?? film.duration;
  const error = find('film-error');
  let video;
  let active = -1;
  launch.hidden = false;
  find('film-length').textContent = film.duration ? clipTime(film.duration) : '';
  find('film-title').textContent = film.title || 'ManiCycle';
  find('film-status').textContent = [film.status, scenes.length && scenes.length + ' chapters'].filter(Boolean).join(' · ');
  strip.hidden = timeline.hidden = !scenes.length;

  function showScene() {
    const t = video.currentTime;
    clock.textContent = clipTime(Math.floor(t)) + ' / ' + clipTime(film.duration);
    if (!scenes.length) return;
    const index = scenes.findLastIndex(scene => t >= scene.at);
    scenes.forEach((scene, i) => {
      const fraction = Math.min(1, Math.max(0, (t - scene.at) / (endAt(i) - scene.at)));
      timeline.children[i].style.setProperty('--played', (100 * fraction) + '%');
    });
    if (index === active) return;
    active = index;
    find('film-current').textContent = scenes[index]?.label || '';
    find('film-number').textContent = String(index + 1).padStart(2, '0');
    Array.from(strip.children).forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    const current = strip.children[index];
    if (current && modal.open) {
      const rect = current.getBoundingClientRect();
      const list = strip.getBoundingClientRect();
      if (rect.bottom > list.bottom || rect.top < list.top) {
        strip.scrollTop += rect.top - list.top - (list.height - rect.height) / 2;
      }
    }
  }

  function loadFilm() {
    active = -1;
    video = videoFor(film, find('film-title').textContent, () => {
      error.textContent = 'The film could not be loaded. Close and reopen the player to retry.';
      error.hidden = false;
    });
    video.addEventListener('timeupdate', showScene);
    video.addEventListener('seeking', showScene);
    video.addEventListener('seeked', showScene);
    video.addEventListener('loadedmetadata', () => {
      find('film-length').textContent = clipTime(Math.round(video.duration));
    });
    find('project-film').replaceChildren(video);
    timeline.replaceChildren();
    strip.replaceChildren(...scenes.map((scene, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      const still = document.createElement('img');
      still.src = scene.image;
      still.alt = '';
      const label = document.createElement('strong');
      label.textContent = scene.label;
      const type = document.createElement('span');
      type.textContent = scene.type;
      const time = document.createElement('small');
      time.textContent = clipTime(Math.floor(scene.at));
      button.append(still, time, label, type);
      const jump = () => playClipFrom(video, scene.at);
      button.addEventListener('click', jump);
      const segment = document.createElement('button');
      segment.type = 'button';
      segment.tabIndex = -1; // The thumbnail list provides the same jumps by keyboard.
      segment.title = time.textContent + ' · ' + scene.label;
      segment.setAttribute('aria-label', segment.title);
      segment.style.flexGrow = endAt(i) - scene.at;
      segment.addEventListener('click', jump);
      timeline.append(segment);
      return button;
    }));
  }

  launch.addEventListener('click', () => {
    if (!video || video.error) {
      error.hidden = true;
      loadFilm();
    }
    modal.showModal();
    active = -1;
    showScene();
    video.play().catch(reason => {
      if (modal.open && reason.name === 'NotAllowedError') {
        error.textContent = 'Press Play in the video to start the film.';
        error.hidden = false;
        video.addEventListener('playing', () => { error.hidden = true; }, {once: true});
      }
    });
  });
  find('close-film').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('close', () => video.pause());
}

function setupPhysicalPairs(pairs) {
  const frames = [...find('hardware-pair').querySelectorAll('figure')];
  const toggle = find('pair-toggle');
  let current, videos = [];
  function updateControls() {
    toggle.disabled = videos.every(video => video.ended || (video.paused && !video.currentTime));
    toggle.textContent = toggle.disabled || videos.some(video => !video.paused) ? 'Pause both' : 'Resume both';
  }
  function selectPair(index) {
    if (current === pairs[index]) return;
    videos.forEach(video => video.pause());
    current = pairs[index];
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    videos = frames.map((frame, i) => {
      const stem = 'assets/physical/' + current.name + (i ? '-wsp' : '-act');
      const label = current.label + (i ? ' after WSP' : ' with initial ACT');
      const media = {src: stem + '.mp4', poster: stem + '.jpg'};
      const video = showMedia(frame.querySelector('.media-stage'), media, label);
      frame.querySelector('small').textContent = 'Cue ' + clipTime(current.cues[i]);
      frame.querySelector('figcaption').textContent = current.captions[i];
      ['play', 'pause', 'ended', 'seeked'].forEach(event => video.addEventListener(event, updateControls));
      return video;
    });
    updateControls();
    const [initial, edited] = data.results.hardware.series;
    find('hardware-outcome').textContent = 'Paired trials · ACT ' + initial.count[index] + ' → WSP ' + edited.count[index];
  }
  const buttons = choiceButtons(find('pair-tasks'), pairs, selectPair);
  find('pair-key').addEventListener('click', () => videos.forEach((video, i) => playClipFrom(video, current.cues[i])));
  find('pair-start').addEventListener('click', () => videos.forEach(video => playClipFrom(video, 0)));
  toggle.addEventListener('click', () => {
    if (videos.some(video => !video.paused)) videos.forEach(video => video.pause());
    else videos.filter(video => !video.ended).forEach(video => video.play().catch(() => {}));
  });
  selectPair(0);
  return selectPair;
}

function setupDeployment({versions, chapters}) {
  const list = find('workflow-chapters');
  const player = find('timelapse-player');
  let version = -1, active = 0, video;
  // Skip the six-frame label dissolve at each internal edit, even on a paused switch.
  const cue = index => chapters[index].at[version] + (index ? 0.2 : 0);
  const chapterButtons = choiceButtons(list, chapters, index => {
    highlight(index);
    playClipFrom(video, cue(index));
  });
  const versionButtons = choiceButtons(find('timelapse-versions'), versions, selectVersion);

  function highlight(index) {
    active = index;
    chapterButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    find('chapter-description').textContent = (index + 1) + ' / ' + chapters.length + ' · ' + chapters[index].label;
    const row = chapterButtons[index];
    if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
    }
  }

  // The two cuts use different playback speeds. Switch at a shared chapter boundary.
  function selectVersion(index) {
    if (version === index) return;
    const resume = video && !video.paused;
    const started = video && (video.currentTime > 0 || resume);
    version = index;
    versionButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === version)));
    const media = versions[index];
    find('timelapse-status').textContent = media.speed + ' · Switch cuts to replay this chapter';
    video = showMedia(player, media, 'SO-101 deployment · ' + media.label);
    chapterButtons.forEach((button, i) => {
      const time = document.createElement('time');
      const at = chapters[i].at[version];
      time.dateTime = 'PT' + at + 'S';
      time.textContent = clipTime(Math.floor(at));
      button.replaceChildren(time, chapters[i].label);
    });
    highlight(active);
    if (started) {
      video.preload = 'metadata';
      video.currentTime = cue(active);
    }
    if (resume) video.play().catch(() => {});
    video.addEventListener('timeupdate', event => {
      if (event.target !== video || video.seeking) return;
      const chapter = chapters.findLastIndex(item => item.at[version] <= video.currentTime + 0.002);
      if (chapter !== active && chapter >= 0) highlight(chapter);
    });
  }
  selectVersion(0);
}

function setupShowcase({projectFilm, workflow, hardwareDemos, physicalPairs, paperMaterials}) {
  setupFilm(projectFilm);
  const selectPair = setupPhysicalPairs(physicalPairs);
  setupFeaturedDemos(hardwareDemos, physicalPairs, selectPair);
  setupDeployment(workflow);

  if (paperMaterials.length) {
    find('supplement').hidden = false;
    const entries = paperMaterials.map(material => {
      const item = document.createElement(material.image ? 'figure' : 'p');
      const link = document.createElement('a');
      link.href = material.href;
      link.className = 'text-link';
      link.textContent = material.label;
      if (material.image) {
        const image = document.createElement('img');
        const caption = document.createElement('figcaption');
        image.src = material.image;
        image.alt = material.alt;
        image.loading = 'lazy';
        caption.append(link);
        if (material.description) caption.append(' ' + material.description);
        item.append(image, caption);
      } else {
        item.append(link);
        if (material.description) item.append(' ' + material.description);
      }
      return item;
    });
    find('paper-materials').replaceChildren(...entries);
  }
}

function setupTaskExplorer(tasks, replays, selectReplay) {
  const picker = find('libero-task');
  const replayLink = find('libero-replay-link');
  const videoLabel = find('libero-task-video-label');
  const stage = find('libero-task-player');
  const readout = find('libero-task-data');
  const rounds = data.results.libero.labels;
  populateLiberoPicker(picker, tasks);
  const map = find('task-map');
  const policies = document.querySelectorAll('[data-policy]');
  const rowLabels = document.createElement('div');
  rowLabels.className = 'row-labels';
  rounds.forEach(round => {
    const label = document.createElement('span');
    label.textContent = round;
    rowLabels.append(label);
  });
  const columns = tasks.map(task => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...rounds.map(() => document.createElement('span')), task.id);
    button.addEventListener('click', () => {
      picker.value = task.id;
      update();
    });
    return button;
  });
  map.append(rowLabels, ...columns);

  function drawMap(policy) {
    map.parentElement.dataset.map = policy;
    policies.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.policy === policy)));
    columns.forEach((button, index) => {
      const task = tasks[index];
      const values = task[policy];
      const scores = values.map((value, i) => rounds[i] + ' ' + value + '%');
      button.title = task.id + ' · ' + task.label + ' · ' + scores.join(', ');
      button.setAttribute('aria-label', button.title);
      values.forEach((value, i) => {
        button.children[i].style.setProperty('--score', value + '%');
        button.children[i].textContent = value + '%';
        button.children[i].classList.toggle('dark-cell', value >= 68);
      });
    });
  }
  policies.forEach(button => button.addEventListener('click', () => drawMap(button.dataset.policy)));
  drawMap('manicycle');

  function update() {
    const task = tasks.find(item => item.id === picker.value);
    const replay = replays.find(item => item.task === task.id);
    columns.forEach((button, i) => button.setAttribute('aria-pressed', String(tasks[i] === task)));
    const selected = columns[tasks.indexOf(task)];
    if (map.scrollWidth > map.clientWidth) {
      map.scrollLeft = selected.offsetLeft - (map.clientWidth - selected.offsetWidth) / 2;
    }
    find('task-context').hidden = !replay?.context;
    find('task-context').textContent = replay?.context || '';
    replayLink.hidden = !replay;
    videoLabel.hidden = !replay || Boolean(task.src);
    if (replay && !task.src) {
      const path = 'assets/media/' + replay.id + '-after';
      videoLabel.textContent = 'ManiCycle replay · ' + replay.afterRound;
      showMedia(stage, {src: path + '.mp4', poster: path + '.jpg'}, replay.title + ' · ' + videoLabel.textContent);
    } else {
      showMedia(stage, task, task.label || task.id, 'Simulation footage pending');
    }
    const table = document.createElement('table');
    table.createCaption().textContent = task.id + ' success rates';
    const head = table.createTHead().insertRow();
    for (const label of ['Round', 'ManiCycle', 'CaP']) {
      const header = document.createElement('th');
      header.scope = 'col';
      header.textContent = label;
      head.append(header);
    }
    const body = table.createTBody();
    rounds.forEach((round, index) => {
      const row = body.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = round;
      row.append(heading);
      row.insertCell().textContent = task.manicycle[index].toFixed(2) + '%';
      row.insertCell().textContent = task.cap[index].toFixed(2) + '%';
    });
    readout.replaceChildren(table);
  }

  replayLink.addEventListener('click', () => {
    const replay = replays.find(item => item.task === picker.value);
    if (replay) {
      stage.querySelector('video')?.pause();
      selectReplay(replay);
    }
  });
  picker.addEventListener('change', update);
  picker.value = replays[0].task;
  update();
}

function setupCoinChart({groups, trials, series, labels}) {
  const scores = find('coin-scores');
  const percent = value => Number(value.toFixed(2)) + '%';

  function selectGroup(index) {
    Array.from(scores.children).forEach((row, i) => {
      row.setAttribute('aria-pressed', String(i === index));
    });
    find('coin-training').textContent = labels[index] + ' · ' + groups[index].method;
    const after = document.createElement('strong');
    after.textContent = percent(series[1].values[index]);
    find('coin-rates').replaceChildren(percent(series[0].values[index]), ' → ', after);
  }

  groups.forEach(({act, updated, method}, index) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.setAttribute('aria-label', labels[index] + ', initial ACT ' + series[0].count[index] +
      ', after ' + method + ' ' + series[1].count[index]);
    row.textContent = labels[index];
    [act, updated].forEach((count, i) => {
      const cell = document.createElement('span');
      const marks = document.createElement('span');
      marks.className = 'coin-marks';
      marks.setAttribute('aria-hidden', 'true');
      for (let n = 0; n < trials; n++) {
        const mark = document.createElement('i');
        if (n < count) mark.className = 'success';
        marks.append(mark);
      }
      cell.append(marks, series[i].count[index]);
      row.append(cell);
    });
    row.addEventListener('click', () => selectGroup(index));
    scores.append(row);
  });
  selectGroup(0);
}

function setupResults(results) {
  setupCoinChart(results.so101);
  setupBenchmark(results);

  const theme = getComputedStyle(document.documentElement);
  const accent = theme.getPropertyValue('--mint').trim();
  const secondary = theme.getPropertyValue('--lavender').trim();
  const axisColor = theme.getPropertyValue('--muted').trim();
  const gridColor = theme.getPropertyValue('--grid').trim();
  const palettes = {libero: [accent, secondary], hardware: [secondary, accent], so101: [secondary, accent]};
  const plot = find('plot');
  const canvas = find('chart');
  const context = canvas.getContext('2d');
  const points = find('chart-points');
  const tooltip = find('chart-tooltip');
  const legend = find('chart-legend');
  const modes = document.querySelectorAll('[data-chart-mode]');
  let selected = results.libero;
  let colors = palettes.libero;
  let visible = new Set();
  let sticky = null;

  function hideTooltip() {
    tooltip.hidden = true;
    points.querySelectorAll('.active').forEach(point => point.classList.remove('active'));
  }

  function showTooltip(point, x, y, label, series, key) {
    points.querySelectorAll('.active').forEach(button => button.classList.remove('active'));
    point.classList.add('active');
    tooltip.replaceChildren();
    const header = document.createElement('strong');
    header.textContent = series.values[key].toFixed(2) + '%';
    tooltip.append(series.name + ' · ' + label, document.createElement('br'), header,
                   ' · ' + series.count[key] + ' successful');
    tooltip.hidden = false;
    tooltip.style.left = Math.max(0, Math.min(x + 12, plot.clientWidth - tooltip.offsetWidth)) + 'px';
    const above = y - tooltip.offsetHeight - 9;
    tooltip.style.top = (above >= 0 ? above : y + 12) + 'px';
  }

  function draw() {
    if (!context) return;
    const {width, height} = plot.getBoundingClientRect();
    if (!width || !height) return;
    const dpi = Math.min(devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(width * dpi);
    canvas.height = Math.round(height * dpi);
    context.setTransform(dpi, 0, 0, dpi, 0, 0);
    const focused = points.contains(document.activeElement) ? document.activeElement.dataset.point : null;
    points.replaceChildren();
    hideTooltip();
    const tight = width < 500;
    const box = {left: tight ? 43 : 51, top: 26, right: width - (tight ? 13 : 28), bottom: height - 46};
    const vertical = value => box.bottom - (box.bottom - box.top) * value / 100;
    const columns = box.right - box.left;
    const step = columns / selected.labels.length;
    const center = index => box.left + step * (index + .5);
    context.font = (tight ? 12 : 14) + 'px system-ui, sans-serif';
    context.textBaseline = 'middle';

    for (let value = 0; value <= 100; value += 25) {
      const y = vertical(value);
      context.strokeStyle = gridColor;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(box.left, y);
      context.lineTo(box.right, y);
      context.stroke();
      context.fillStyle = axisColor;
      context.textAlign = 'right';
      context.fillText(value + '%', box.left - 9, y);
    }
    context.textAlign = 'center';
    selected.labels.forEach((label, index) => {
      context.fillStyle = axisColor;
      context.fillText(label, center(index), box.bottom + 25, step);
    });

    function createPoint(series, s, key, x, y) {
      const label = selected === results.so101 && s === 1
        ? selected.labels[key] + ' · ' + selected.groups[key].method
        : selected.labels[key];
      const name = s + '-' + key;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chart-point';
      button.dataset.point = name;
      button.setAttribute('aria-label', label + ', ' + series.name + ', ' + series.values[key].toFixed(2) + ' percent, ' + series.count[key]);
      button.style.left = x + 'px';
      button.style.top = y + 'px';
      button.style.setProperty('--series', colors[s]);
      const show = () => showTooltip(button, x, y, label, series, key);
      const leave = () => {
        if (sticky !== name && document.activeElement !== button) hideTooltip();
      };
      button.addEventListener('pointerenter', () => { if (!sticky) show(); });
      button.addEventListener('focus', show);
      button.addEventListener('pointerleave', leave);
      button.addEventListener('blur', leave);
      button.addEventListener('click', () => {
        if (sticky === name) {
          sticky = null;
          hideTooltip();
          return;
        }
        sticky = name;
        show();
      });
      points.append(button);
      if (sticky === name) show();
      if (focused === name) button.focus({preventScroll: true});
    }

    const active = selected.series.map((series, index) => ({series, index})).filter(({index}) => visible.has(index));
    active.forEach(({series, index: s}, offset) => {
      const color = colors[s];
      context.strokeStyle = color;
      context.fillStyle = color;
      if (selected.type === 'line') {
        context.setLineDash(s === 1 ? [8, 5] : []);
        context.lineWidth = 2.5;
        context.beginPath();
        series.values.forEach((value, index) => {
          const x = center(index);
          const y = vertical(value);
          if (index === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        });
        context.stroke();
        context.setLineDash([]);
        series.values.forEach((value, index) => {
          const x = center(index);
          const y = vertical(value);
          context.beginPath();
          context.arc(x, y, 5, 0, Math.PI * 2);
          context.fill();
          context.save();
          context.font = '600 ' + (tight ? 11 : 14) + 'px system-ui, sans-serif';
          context.fillText(value.toFixed(2) + '%', x, y + (s ? 18 : -18), step - 4);
          context.restore();
          createPoint(series, s, index, x, y);
        });
      } else {
        const bar = Math.min(step * (tight ? .32 : .22), 58);
        series.values.forEach((value, index) => {
          const x = center(index) + (offset - (active.length - 1) / 2) * (bar + 8);
          const y = vertical(value);
          context.fillRect(x - bar / 2, y, bar, box.bottom - y);
          context.save();
          context.font = '600 ' + (tight ? 11 : 14) + 'px system-ui, sans-serif';
          context.fillText(series.count[index], x, y - 13, bar + 7);
          context.restore();
          createPoint(series, s, index, x, y);
        });
      }
    });
  }

  function updateLegend() {
    legend.querySelectorAll('button').forEach((button, index) => {
      const exists = visible.has(index);
      button.setAttribute('aria-pressed', String(exists));
      button.disabled = exists && visible.size === 1;
    });
  }

  function makeTable() {
    const table = document.createElement('table');
    const head = table.createTHead().insertRow();
    function header(row, content, scope) {
      const th = document.createElement('th');
      th.scope = scope;
      th.textContent = content;
      row.append(th);
    }
    header(head, selected.columnLabel || (selected.type === 'line' ? 'Round' : 'Task'), 'col');
    selected.series.forEach(series => header(head, series.name, 'col'));
    const body = table.createTBody();
    selected.labels.forEach((label, index) => {
      const row = body.insertRow();
      const rowLabel = selected === results.so101 ? label + ' · ' + selected.groups[index].method : label;
      header(row, rowLabel, 'row');
      selected.series.forEach(series => {
        row.insertCell().textContent = series.values[index].toFixed(2) + '% (' + series.count[index] + ')';
      });
    });
    find('chart-table').replaceChildren(table);
  }

  function select(mode) {
    selected = results[mode];
    colors = palettes[mode];
    visible = new Set(selected.series.map((_, index) => index));
    sticky = null;
    modes.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.chartMode === mode)));
    find('chart-title').textContent = selected.title;
    find('chart-description').textContent = selected.description;
    if (mode === 'hardware') {
      const means = selected.series.map(s => s.values.reduce((a,b) => a+b,0) / s.values.length);
      find('chart-description').textContent = 'Two-task mean · ' + means[0].toFixed(1) + '% → ' + means[1].toFixed(1) + '% (+' + (means[1]-means[0]).toFixed(1) + ' pp). Each bar shows successes out of 13 starts.';
    }
    find('chart-scope').textContent = selected.scope;
    find('chart-note').textContent = selected.note;
    legend.replaceChildren();
    selected.series.forEach((series, index) => {
      const button = document.createElement('button');
      const mark = document.createElement('span');
      mark.className = 'legend-dot';
      mark.style.setProperty('--series', colors[index]);
      button.type = 'button';
      button.append(mark, series.name);
      button.addEventListener('click', () => {
        if (visible.has(index)) visible.delete(index);
        else visible.add(index);
        sticky = null;
        updateLegend();
        draw();
      });
      legend.append(button);
    });
    updateLegend();
    makeTable();
    draw();
  }

  modes.forEach(button => button.addEventListener('click', () => {
    if (selected !== results[button.dataset.chartMode]) select(button.dataset.chartMode);
  }));
  document.querySelectorAll('[data-results]').forEach(link => {
    link.addEventListener('click', () => select(link.dataset.results));
  });
  plot.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      sticky = null;
      hideTooltip();
    }
  });
  plot.addEventListener('pointerleave', () => {
    if (!sticky && !points.contains(document.activeElement)) hideTooltip();
  });
  new ResizeObserver(draw).observe(plot);
  select('libero');
}

function setupMethodFlow() {
  const diagram = find('method-flow');
  const steps = diagram.querySelectorAll('button[aria-controls]');
  const pointerMotion = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  diagram.addEventListener('pointermove', event => {
    if (!pointerMotion.matches) return;
    const rect = diagram.getBoundingClientRect();
    diagram.style.setProperty('--spot-x', event.clientX - rect.left + 'px');
    diagram.style.setProperty('--spot-y', event.clientY - rect.top + 'px');
  });
  steps.forEach(step => {
    step.addEventListener('click', () => {
      if (step.getAttribute('aria-pressed') === 'true') return;
      steps.forEach(button => {
        const selected = button === step;
        button.setAttribute('aria-pressed', String(selected));
        find(button.getAttribute('aria-controls')).hidden = !selected;
      });
    });
  });
  document.querySelectorAll('[data-step]').forEach(link => {
    link.addEventListener('click', () => {
      const destination = Array.from(steps).find(step => step.getAttribute('aria-controls') === link.dataset.step);
      destination?.click();
    });
  });
}

setupMethodFlow();
const selectReplay = setupReplays(data.replays, data.liberoTasks);
setupResults(data.results);
setupShowcase(data);
setupTaskExplorer(data.liberoTasks, data.replays, selectReplay);

function setupCycleArt() {
  const canvas = find('cycle');
  const context = canvas.getContext('2d');
  if (!context) return;
  const panel = canvas.parentElement;
  const motion = find('motion-toggle');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const stops = [
    {angle: -0.91, label: panel.querySelector('[data-step="method-diagnose"]')},
    {angle: 2.3, label: panel.querySelector('[data-step="method-wsp"]')},
    {angle: -2.52, label: panel.querySelector('[data-step="method-verify"]')}
  ];
  const ribbon = document.createElement('canvas');
  const ink = ribbon.getContext('2d');
  let width, height;
  let running = !preference.matches;
  let visible = false;
  let frame;
  let elapsed = 0;
  let previousTime;
  let hover = null;
  const tau = 2 * Math.PI;

  // A family of figure-eight curves forms a twisted ribbon. It is decorative, not a recorded trajectory.
  function point(angle, strand = 0) {
    const x = .5 + (.397 + strand * .065) * Math.sin(angle) + .034 * strand * Math.cos(angle);
    const y = .515 + (.26 + .093 * strand) * Math.sin(2 * angle) - .113 * Math.sin(angle)
      + .062 * strand * Math.cos(2 * angle + .4);
    return [x * width, y * height];
  }

  function layout() {
    width = panel.clientWidth;
    height = panel.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    for (const surface of [canvas, ribbon]) {
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(height * ratio);
      surface.getContext('2d').scale(ratio, ratio);
    }
    const gradient = ink.createLinearGradient(width * .06, height, width * .94, 0);
    gradient.addColorStop(0, '#3c8fcf');
    gradient.addColorStop(.36, '#8ac2ef');
    gradient.addColorStop(.68, '#79cdeb');
    gradient.addColorStop(1, '#3d75dd');
    ink.strokeStyle = gradient;
    ink.lineWidth = width < 400 ? .7 : .9;
    const count = width < 400 ? 22 : 34;
    for (let i = 0; i <= count; i++) {
      const strand = 2 * i / count - 1;
      ink.globalAlpha = .58 + .35 * Math.abs(strand);
      ink.beginPath();
      for (let sample = 0; sample <= 320; sample++) {
        ink.lineTo(...point(tau * sample / 320, strand));
      }
      ink.closePath();
      ink.stroke();
    }
    stops.forEach(({angle, label}) => {
      const [x, y] = point(angle);
      label.style.left = x + 'px';
      label.style.top = y + 'px';
    });
    draw();
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    context.drawImage(ribbon, 0, 0, width, height);
    for (let i = 0; i < 5; i++) {
      const angle = elapsed * .00055 + tau * i / 5;
      const strand = .82 * Math.sin(i * 4);
      context.beginPath();
      for (let j = 0; j <= 22; j++) context.lineTo(...point(angle - j * .01, strand));
      context.strokeStyle = i % 2 ? '#3498c7' : '#182b49';
      context.lineWidth = 2;
      context.stroke();
      context.beginPath();
      context.arc(...point(angle, strand), 3.5, 0, tau);
      context.fillStyle = i % 2 ? '#3498c7' : '#182b49';
      context.fill();
      context.strokeStyle = 'white';
      context.lineWidth = 1.2;
      context.stroke();
    }
    if (hover && running) {
      // A small magnifying lens follows the pointer over the strands.
      context.save();
      context.beginPath();
      context.arc(hover.x, hover.y, 41, 0, tau);
      context.clip();
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, width, height);
      context.translate(-hover.x * .9, -hover.y * .9);
      context.drawImage(ribbon, 0, 0, width * 1.9, height * 1.9);
      context.restore();
      context.strokeStyle = '#00629b';
      context.lineWidth = 1.3;
      context.stroke();
    }
  }

  function animate(time) {
    if (previousTime !== undefined) elapsed += Math.min(60, time - previousTime);
    previousTime = time;
    draw();
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    previousTime = undefined;
    motion.title = running ? 'Pause animation' : 'Play animation';
    motion.setAttribute('aria-label', motion.title);
    motion.classList.toggle('paused', !running);
    if (visible && running) frame = requestAnimationFrame(animate);
    else draw();
  }

  motion.addEventListener('click', () => {
    running = !running;
    syncMotion();
  });
  preference.addEventListener('change', () => {
    running = !preference.matches;
    syncMotion();
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') hover = {x: event.offsetX, y: event.offsetY};
  });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  new ResizeObserver(layout).observe(panel);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(canvas);
  layout();
}

function setupBenchmark({libero,hardware,so101}) {
  // Calculate gains from counts before rounding the two displayed rates.
  const rate = count => {
    const [successes, trials] = count.split('/').map(Number);
    return successes / trials * 100;
  };
  const rows = [
    ['LIBERO', 'libero', rate(libero.series[0].count[0]), rate(libero.series[0].count[2]), 'Two updates'],
    ...[hardware, so101].flatMap(set => set.labels.map((label,i)=>[
      set === hardware ? label : 'SO-101 · '+label, set === hardware ? 'hardware' : 'so101',
      rate(set.series[0].count[i]), rate(set.series[1].count[i]), set === so101 ? set.groups[i].method : 'WSP'
    ]))
  ];
  for (const [label,mode,before,after,update] of rows) {
    const link = document.createElement('a');
    link.className = 'score';
    link.href = '#charts';
    link.dataset.results = mode;
    const name = document.createElement('span');
    name.textContent = label;
    const change = document.createElement('small');
    change.textContent = update;
    name.append(change);
    const bars = document.createElement('div');
    bars.setAttribute('aria-hidden','true');
    for (const value of [after,before]) {
      const bar = document.createElement('i');
      bar.style.width = value+'%';
      bars.append(bar);
    }
    const metric = document.createElement('b');
    metric.textContent = '+'+(after-before).toFixed(2)+' pp';
    const detail = document.createElement('small');
    detail.textContent = before.toFixed(2)+'% → '+after.toFixed(2)+'%';
    metric.append(detail);
    link.setAttribute('aria-label',label+' · '+update+' · '+detail.textContent+' · See chart');
    link.append(name,bars,metric);
    find('bench').append(link);
  }
}

function setupNavigation() {
  const menu = find('menu');
  const nav = find('chapters');
  const dock = find('dock');
  const sections = Array.from(nav.querySelectorAll('a'), a=>document.querySelector(a.hash));
  const links = document.querySelectorAll('#chapters a,#dock a');
  function closeMenu() { menu.setAttribute('aria-expanded','false'); nav.classList.remove('open'); }
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded',String(nav.classList.toggle('open')));
  });
  document.addEventListener('click',e=>{if(!menu.contains(e.target)) closeMenu()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && nav.classList.contains('open')) {closeMenu();menu.focus()}
  });
  function update() {
    const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
    const index = atEnd ? sections.length - 1 :
      sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .33);
    document.body.classList.toggle('scrolled',scrollY>18);
    dock.hidden = index<1;
    links.forEach(a=>{
      if (a.hash==='#'+sections[index]?.id) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  function syncPlayer() {
    const foreground = [...document.querySelectorAll('video:not([data-preview])')].some(video => {
      const rect = video.getBoundingClientRect();
      return !video.paused && rect.top < innerHeight && rect.bottom > 0;
    });
    dock.classList.toggle('watching', foreground);
  }
  for (const event of ['play','pause','ended']) document.addEventListener(event, syncPlayer, true);
  window.addEventListener('scroll',syncPlayer,{passive:true});
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  update();
}

function setupPreviews() {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  let enabled = !preference.matches;
  const toggle = find('reel-toggle');
  const gallery = find('demo-choices');
  const localToggle = document.createElement('button');
  localToggle.className='pause-grid';
  gallery.after(localToggle);
  function sync() {
    toggle.classList.toggle('paused',!enabled);
    toggle.title = enabled ? 'Pause previews' : 'Play previews';
    toggle.setAttribute('aria-label',toggle.title);
    localToggle.textContent = toggle.title;
    const playing = enabled && !document.hidden && !document.querySelector('dialog[open]');
    for (const video of visible) {
      if (playing) video.play().catch(()=>{});
      else video.pause();
    }
  }
  for(const control of [toggle,localToggle]) control.addEventListener('click',()=>{enabled=!enabled;sync()});
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if(entry.isIntersecting) visible.add(entry.target);
      else {visible.delete(entry.target);entry.target.pause()}
    }
    sync();
  },{threshold:.1});
  document.querySelectorAll('[data-preview]').forEach(video=>observer.observe(video));
  preference.addEventListener('change',()=>{enabled=!preference.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  document.querySelectorAll('dialog').forEach(dialog=>new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']}));
  sync();
}
setupPreviews();

setupCycleArt();
setupNavigation();

const deltas = data.liberoTasks.map(t=>t.manicycle[2]-t.manicycle[0]);
find('breakdown').textContent = 'From R1 to R3, success rose on ' + deltas.filter(v=>v>0).length + ' tasks, held steady on ' + deltas.filter(v=>v===0).length + ' and fell on ' + deltas.filter(v=>v<0).length + '. Darker cells indicate higher success rates.';
document.querySelectorAll('[data-case]').forEach(a => a.addEventListener('click',()=>{
  const select = find('libero-task');
  select.value = a.dataset.case;
  select.dispatchEvent(new Event('change'));
}));
for (const button of ['pair-key','pair-start','pair-toggle']) {
  find(button).addEventListener('click', () => {
    const pair = find('hardware-pair');
    if (innerWidth <= 680 && pair.getBoundingClientRect().top < 60) {
      pair.scrollIntoView({block:'start',behavior:'instant'});
    }
  });
}

function setupCitation() {
  const button = find('copy-bibtex');
  const label = button.querySelector('span');
  const source = find('bibtex');
  const help = find('citation-help');
  if (location.protocol === 'file:') {
    const download = document.querySelector('#citation a[download="manicycle.bib"]');
    download.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(source.textContent + '\n');
  }
  let reset;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(reset);
    help.textContent = '';
    try {
      await navigator.clipboard.writeText(source.textContent);
      label.textContent = 'Copied!';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(source);
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Selected';
      help.textContent = 'Copy the selected text using your device’s Copy command, or download the .bib file.';
    }
    reset = setTimeout(() => { label.textContent = 'Copy BibTeX'; }, 2400);
  });
}

setupCitation();
