(() => {
  'use strict';

  const questionSelector = '.exam-question';
  const unsupportedMedia = 'video,audio,canvas,iframe,object,embed';
  const choiceSelector = 'input[type="radio"],input[type="checkbox"]';
  const questionInterval = 4000;
  const diagramReference = /如图|见图|下图|上图|图中|读图|从图|箭头|图[一二三四1-9a-d]|[看根据对比].{0,8}分孔图/i;
  const illustrativeTopics = [
    '双面板阻焊开窗区域单边至少需要保留多宽',
    '铜厚为1oz的多层板，嘉立创可制作的金属化插件孔焊环参数是多少',
  ];

  function normalize(text) {
    return text.normalize('NFKC').toLowerCase()
      .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
      .replace(/μ/g, 'u').replace(/[\s\u200b-\u200d\ufeff]/g, '');
  }

  function stemKey(text) {
    return normalize(text)
      .replace(/^\d+[.、]/, '')
      .replace(/(?:[?。!]|\((?:\d+(?:\.\d+)?分)?\))+$/, '');
  }

  function choiceKey(text, images) {
    const normalized = normalize(text).replace(/^[a-z][.、):]/, '');
    return JSON.stringify([normalized, images]);
  }

  function imagePaths(element, exclude = null) {
    const paths = [...element.querySelectorAll('img')].filter(image => !exclude?.contains(image)).map(image => {
      const sources = [image.getAttribute('data-src'), image.getAttribute('data-original'), image.currentSrc, image.getAttribute('src')];
      for (const source of sources.filter(Boolean)) {
        const url = URL.parse(source, location.href);
        if (url && url.protocol === 'https:' && /\/ksx_prod\/\d+\/image\/\d{8}\/[^/]+$/.test(url.pathname)) {
          return url.pathname;
        }
      }
      return null;
    });
    return [...new Set(paths)];
  }

  function signature(stem, images, multiple, keys) {
    return JSON.stringify([stemKey(stem), images, multiple, [...keys].sort()]);
  }

  const bank = new Map();
  const textBank = new Map();

  function putAnswer(index, id, answer, substituteDiagram = false) {
    const existing = index.get(id);
    if (!existing) {
      if (existing === undefined) index.set(id, { answer, substituteDiagram });
      return;
    }
    index.set(id, existing.answer !== answer ? null : { answer, substituteDiagram: existing.substituteDiagram || substituteDiagram });
  }

  for (const [stem, images, multiple, options, reviewed] of [...jlcOfflineBank, ...jlcCommunityBank]) {
    const keys = options.map(([text, choiceImages]) => choiceKey(text, choiceImages));
    if (new Set(keys).size !== keys.length) continue;
    const id = signature(stem, images, multiple, keys);
    const answer = JSON.stringify(keys.filter((_, index) => options[index][2]).sort());
    putAnswer(bank, id, answer);
    const checkedIllustration = reviewed || illustrativeTopics.some(topic => stemKey(stem).endsWith(stemKey(topic)));
    if ((checkedIllustration || !diagramReference.test(stem)) &&
        options.every(([text, optionImages]) => text.trim() && !optionImages.length && !diagramReference.test(text))) {
      putAnswer(textBank, signature(stem, [], multiple, keys), answer, checkedIllustration || !images.length);
    }
  }

  function questionContainer(question) {
    for (let parent = question; parent && parent !== document.body; parent = parent.parentElement) {
      const containsOtherQuestion = [...parent.querySelectorAll(questionSelector)]
        .some(element => element !== question);
      if (containsOtherQuestion) return null;
      const choices = parent.querySelector('.answers');
      if (choices) return { scope: parent, area: choices };
    }
    return null;
  }

  function readQuestion(question) {
    const title = question.querySelector('.question-name');
    const container = questionContainer(question);
    if (!title || !container || container.scope.querySelector(unsupportedMedia)) return null;
    const { scope, area } = container;

    const images = imagePaths(scope, area);
    const inputs = [...area.querySelectorAll(choiceSelector)];
    const multiple = inputs[0]?.type === 'checkbox';
    if (inputs.length < 2 || inputs.some(input =>
      input.matches(':disabled') || (input.type === 'checkbox') !== multiple,
    )) return null;

    const options = [];
    for (const input of inputs) {
      const label = [...input.labels].find(element => area.contains(element));
      if (!label) return null;
      const choiceImages = imagePaths(label);
      const text = label.textContent;
      if (!text.trim() && !choiceImages.length) return null;
      options.push({ input, label, key: choiceKey(text, choiceImages), graphical: choiceImages.length > 0 });
    }
    const keys = options.map(option => option.key);
    const hasGraphicalOptions = options.some(option => option.graphical);
    if (new Set(keys).size !== keys.length) {
      return hasGraphicalOptions ? { options, selected: null, diagram: true } : null;
    }
    const id = signature(title.textContent, images, multiple, keys);
    const textId = signature(title.textContent, [], multiple, keys);
    const match = bank.get(id);
    const textMatch = hasGraphicalOptions ? undefined : textBank.get(textId);
    const allowedFallback = textMatch &&
      (textMatch.substituteDiagram || images.length === 0 || images.includes(null));
    const selected = match ?? (match !== null && allowedFallback ? textMatch : null);
    return { id, options, selected, diagram: !selected && (images.length > 0 || hasGraphicalOptions), fallback: !!selected && !match };
  }

  function scan() {
    const visibleQuestions = [...document.querySelectorAll(questionSelector)].filter(element =>
      element.getClientRects().length && getComputedStyle(element).visibility === 'visible',
    );
    const plans = [];
    let answered = 0;
    let unreadable = 0;
    let diagrams = 0;
    for (const question of visibleQuestions) {
      try {
        const result = readQuestion(question);
        if (!result) {
          unreadable += 1;
          continue;
        }
        if (result.options.some(option => option.input.checked)) {
          answered += 1;
          continue;
        }
        if (result.selected) plans.push({ question, id: result.id, selected: result.selected, fallback: result.fallback });
        else if (result.diagram) diagrams += 1;
      } catch {
        unreadable += 1;
      }
    }
    return { plans, answered, unreadable, diagrams, other: visibleQuestions.length - plans.length - answered };
  }

  function fillQuestion(plan) {
    if (!plan.question.isConnected) return 'skipped';
    const current = readQuestion(plan.question);
    if (!current || current.id !== plan.id || current.selected?.answer !== plan.selected.answer) return 'skipped';
    if (current.options.some(({ input }) => input.checked)) return 'answered';

    const answers = new Set(JSON.parse(current.selected.answer));
    for (const { input, label, key } of current.options) {
      if (answers.has(key) && input.isConnected && !input.matches(':disabled') && !input.checked) label.click();
    }
    return current.options.every(({ input, key }) => input.isConnected && input.checked === answers.has(key))
      ? 'filled' : 'skipped';
  }

  function mount() {
    if (!document.querySelector(questionSelector) || !document.body) return false;
    const host = document.createElement('div');
    host.id = 'jlc-offline-exam-helper';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host { position: fixed; z-index: 2147483647; right: 18px; bottom: 82px; }
        section {
          background: #fff; color: #192439; border: 1px solid #d6e1f1; border-radius: 10px;
          padding: 12px; box-shadow: 0 4px 18px #182b4d26; min-width: 190px;
          font: 13px/1.5 system-ui, "Microsoft YaHei", sans-serif;
        }
        header { display: flex; justify-content: space-between; align-items: center; }
        p { margin: 8px 0; max-width: 224px; }
        button { cursor: pointer; border: 0; border-radius: 5px; padding: 7px 9px; font: inherit; }
        #fill { background: #174cb6; color: #fff; }
        button:disabled { opacity: .55; cursor: default; }
        button[hidden] { display: none; }
        #toggle { background: transparent; color: #314b75; padding: 2px 6px; }
        menu { padding: 0; margin: 0; display: flex; gap: 6px; }
      </style>
      <section aria-label="嘉立创离线题库助手">
        <header><strong>嘉立创离线题库</strong><button id="toggle" type="button" aria-expanded="true" aria-label="收起面板">−</button></header>
        <div id="body">
          <p role="status">点击预览，查看当前页有多少题可匹配。</p>
          <p id="details" hidden></p>
          <menu>
            <button id="preview" type="button">预览匹配</button>
            <button id="fill" type="button">逐题勾选</button>
            <button id="stop" type="button" hidden>停止</button>
          </menu>
        </div>
      </section>
    `;
    const status = shadow.querySelector('[role="status"]');
    const details = shadow.querySelector('#details');
    const toggle = shadow.querySelector('#toggle');
    const body = shadow.querySelector('#body');
    const preview = shadow.querySelector('#preview');
    const start = shadow.querySelector('#fill');
    const stop = shadow.querySelector('#stop');
    let batch = null;
    toggle.onclick = () => {
      body.hidden = !body.hidden;
      toggle.textContent = body.hidden ? '+' : '−';
      toggle.setAttribute('aria-expanded', String(!body.hidden));
      toggle.setAttribute('aria-label', body.hidden ? '展开面板' : '收起面板');
    };
    function showDetails({ plans, unreadable, diagrams, other }) {
      const textMatches = plans.filter(plan => plan.fallback).length;
      const unlisted = other - diagrams - unreadable;
      details.textContent = `文字复核匹配 ${textMatches} · 图片或图文待核对 ${diagrams} · 题面未匹配 ${unlisted} · 选项未识别 ${unreadable}`;
      details.hidden = false;
    }
    preview.onclick = () => {
      const result = scan();
      const { plans, answered, other } = result;
      status.textContent = `匹配 ${plans.length} 题，已答 ${answered} 题，待核对 ${other} 题。`;
      showDetails(result);
    };

    function finish(stopped) {
      const { result, filled, answered, timer } = batch;
      clearTimeout(timer);
      batch = null;
      preview.disabled = start.disabled = false;
      stop.hidden = true;
      const remaining = result.other + result.plans.length - filled - answered;
      const action = stopped ? '已停止，已勾选' : '已勾选';
      status.textContent = `${action} ${filled} 题，保留 ${result.answered + answered} 道已答题，待核对 ${remaining} 题。`;
    }

    function nextQuestion() {
      if (!host.isConnected) {
        finish(true);
        return;
      }
      const plans = batch.result.plans;
      try {
        const outcome = fillQuestion(plans[batch.processed]);
        if (outcome === 'filled') batch.filled += 1;
        if (outcome === 'answered') batch.answered += 1;
      } catch {
        // The question may have changed while the batch was waiting.
      }
      batch.processed += 1;
      if (batch.processed === plans.length) {
        finish(false);
        return;
      }
      status.textContent = `已处理 ${batch.processed}/${plans.length} 题，已勾选 ${batch.filled} 题。`;
      batch.timer = setTimeout(nextQuestion, questionInterval);
    }

    start.onclick = () => {
      if (batch) return;
      const result = scan();
      showDetails(result);
      if (result.plans.length === 0) {
        status.textContent = `没有可勾选的题，已答 ${result.answered} 题，待核对 ${result.other} 题。`;
        return;
      }
      batch = { result, processed: 0, filled: 0, answered: 0, timer: setTimeout(nextQuestion, questionInterval) };
      preview.disabled = start.disabled = true;
      stop.hidden = false;
      const seconds = result.plans.length * questionInterval / 1000;
      status.textContent = `已处理 0/${result.plans.length} 题，预计 ${seconds} 秒。`;
    };
    stop.onclick = () => {
      if (batch) finish(true);
    };
    window.addEventListener('pagehide', () => {
      if (batch) finish(true);
    });
    document.body.append(host);
    return true;
  }

  if (!mount()) {
    const observer = new MutationObserver(() => {
      if (mount()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
