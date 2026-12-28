'use strict';

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  return `${pad2(Math.floor(seconds / 60))}:${pad2(seconds % 60)}`;
}

function mockSecondsLeft(deadline) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function buildMockTimerChip(deadline) {
  const seconds = mockSecondsLeft(deadline);
  return h('span', {
    class: `timer-chip${seconds <= URGENT_TIMER_SECONDS ? ' is-urgent' : ''}`,
    id: 'mock-timer',
    role: 'timer',
    'aria-label': `Time remaining ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`
  },
    icon('clock'),
    h('span', { id: 'mock-timer-text' }, formatClock(seconds))
  );
}

function updateMockTimerUI(remainingMs) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const text = formatClock(seconds);
  const timer = document.getElementById('mock-timer');
  const timerText = document.getElementById('mock-timer-text');
  if (timerText) timerText.textContent = text;
  if (timer) {
    timer.classList.toggle('is-urgent', seconds <= URGENT_TIMER_SECONDS);
    timer.setAttribute('aria-label', `Time remaining ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`);
  }
  const statusEl = document.getElementById('top-status');
  if (statusEl) statusEl.textContent = `MOCK // ${text}`;
}

function tickMock() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.finished) return;
  const remainingMs = session.mock.deadline - Date.now();
  if (remainingMs <= 0) {
    finishMock({ timedOut: true });
    return;
  }
  updateMockTimerUI(remainingMs);
}

function startMockSession() {
  const course = getCurrentCourse();
  if (!course || course.questions.length === 0) {
    renderModesScreen('NO QUESTIONS AVAILABLE // ADD A BANK FIRST.');
    return;
  }
  clearMockTimer();
  const count = Math.min(MOCK_QUESTION_COUNT, course.questions.length);
  const attempts = shuffle(course.questions).slice(0, count).map(prepareAttempt);
  state.lastSummary = null;
  state.session = {
    mode: 'mock',
    courseCode: course.code,
    queue: [],
    current: null,
    feedback: null,
    results: [],
    mock: {
      attempts,
      answers: new Array(attempts.length).fill(null),
      index: 0,
      deadline: Date.now() + MOCK_TIMER_MINUTES * 60 * 1000,
      finished: false,
      confirmSubmit: false
    }
  };
  persistSession();
  mockTimerId = window.setInterval(tickMock, 250);
  renderMockQuestion({ scrollTop: true, centerCurrentChip: true });
}

function buildMockFill(index, selected, disabled) {
  const input = h('input', {
    id: 'fill-answer',
    class: 'text-input',
    type: 'text',
    inputmode: 'text',
    placeholder: 'ENTER ANSWER',
    autocomplete: 'off',
    autocapitalize: 'off',
    value: typeof selected === 'string' ? selected : '',
    disabled: Boolean(disabled),
    'aria-describedby': 'mock-fill-hint'
  });

  input.addEventListener('input', () => {
    const session = state.session;
    if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
    const value = input.value;
    session.mock.answers[index] = value.trim() === '' ? null : value;
    persistSession();
    refreshMockStatusUI();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    const session = state.session;
    if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
    if (session.mock.index < session.mock.attempts.length - 1) navigateMock(1);
    else requestMockSubmit();
  });

  return h('div', { class: 'fill-form' },
    h('label', { class: 'field-label', for: 'fill-answer' }, 'TYPE YOUR ANSWER'),
    h('div', { class: 'fill-row' }, input),
    h('p', { class: 'field-hint', id: 'mock-fill-hint' },
      'CAPITALISATION AND EXTRA SPACES ARE IGNORED // GRADED AT THE END'
    )
  );
}

function renderMockQuestion(options = {}) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  const mock = session.mock;
  const attempt = mock.attempts[mock.index];
  if (!attempt) return;
  const course = getCurrentCourse();
  const courseCode = session.courseCode || (course ? course.code : 'COURSE');
  const question = attempt.q;
  const total = mock.attempts.length;
  const index = mock.index;
  const selected = mock.answers[index];
  const answeredCount = mock.answers.filter(hasMockAnswer).length;
  const confirmOpen = mock.confirmSubmit;
  const seconds = mockSecondsLeft(mock.deadline);

  const head = buildScreenHead({
    index: 'MOCK',
    title: 'MOCK EXAM',
    subtitle: `${courseCode} // ${course ? course.title : 'COURSE'} // NO FEEDBACK UNTIL THE END`,
    glyph: 'clock',
    action: h('button', {
      type: 'button',
      class: 'micro-button',
      'aria-label': 'Abandon mock and discard answers',
      onclick: abandonMock
    }, icon('x'), 'EXIT')
  });

  const questionHeader = h('div', { class: 'question-header' },
    h('div', { class: 'progress-meta' },
      h('span', { class: 'progress-label' }, `QUESTION ${pad2(index + 1)} / ${pad2(total)}`),
      h('span', { class: 'progress-mode', id: 'mock-answered-label' },
        `ANSWERED ${pad2(answeredCount)} / ${pad2(total)}`
      ),
      buildMockTimerChip(mock.deadline)
    ),
    buildSegmentedMeter(total, index + 1, `Question ${index + 1} of ${total}`)
  );

  const palette = h('div', { class: 'mock-palette-wrap' },
    h('span', { class: 'field-label', id: 'mock-palette-label' }, 'JUMP TO QUESTION'),
    h('div', {
      class: 'mock-palette',
      role: 'group',
      'aria-labelledby': 'mock-palette-label'
    }, mock.attempts.map((item, i) => {
      const isAnswered = hasMockAnswer(mock.answers[i]);
      const isCurrent = i === index;
      const classes = ['mock-chip'];
      if (isAnswered) classes.push('is-answered');
      if (isCurrent) classes.push('is-current');
      return h('button', {
        type: 'button',
        class: classes.join(' '),
        dataset: { index: i },
        'aria-label': `Question ${i + 1}, ${isAnswered ? 'answered' : 'unanswered'}`,
        'aria-current': isCurrent ? 'step' : null,
        onclick: () => jumpMock(i)
      }, pad2(i + 1));
    }))
  );

  const tags = h('div', { class: 'question-tags' },
    h('span', { class: 'tag' }, icon('tag'), question.topic),
    question.check
      ? h('span', {
        class: 'tag verify-tag',
        title: 'Not confirmed by the supplied materials'
      }, icon('alert'), 'VERIFY THIS')
      : null
  );

  let answerArea;
  if (question.type === 'mcq') {
    answerArea = h('div', { class: 'options' },
      attempt.options.map((option, i) => {
        const isSelected = selected === i;
        return h('button', {
          type: 'button',
          class: `option${isSelected ? ' is-selected' : ''}`,
          disabled: confirmOpen,
          'aria-pressed': isSelected ? 'true' : 'false',
          dataset: { optionIndex: i },
          'aria-label': `Option ${String.fromCharCode(97 + i)}: ${option.text}`,
          onclick: confirmOpen ? null : () => selectMockOption(i)
        },
          h('span', { class: 'option-key' }, String.fromCharCode(97 + i)),
          h('span', { class: 'option-text' }, option.text),
          h('span', { class: 'option-indicator', 'aria-hidden': 'true' }, icon(isSelected ? 'radioOn' : 'radio'))
        );
      })
    );
  } else {
    answerArea = buildMockFill(index, selected, confirmOpen);
  }

  const questionPanel = h('div', { class: 'question-panel' },
    tags,
    h('h2', { class: 'question-title' }, question.question),
    answerArea
  );

  const children = [
    head,
    buildStorageWarning(),
    questionHeader,
    palette,
    questionPanel
  ];

  if (confirmOpen) {
    const unanswered = total - answeredCount;
    children.push(h('div', { class: 'callout callout--warning cut-xs' },
      h('span', { class: 'callout-icon', 'aria-hidden': 'true' }, icon('alert')),
      h('div', {},
        h('span', { class: 'callout-label' }, 'SUBMIT MOCK NOW?'),
        h('p', { class: 'callout-text' },
          unanswered > 0
            ? `${unanswered} UNANSWERED QUESTION${unanswered === 1 ? '' : 'S'} WILL COUNT AS MISSED // YOU CAN STILL REVIEW.`
            : 'ALL QUESTIONS ANSWERED // SUBMITTING LOCKS YOUR ANSWERS AND SHOWS YOUR RESULTS.'
        )
      )
    ));
    children.push(h('div', { class: 'mock-actions' },
      h('button', {
        type: 'button',
        class: 'btn btn--secondary cut-xs',
        dataset: { action: 'mock-cancel' },
        onclick: cancelMockSubmit
      }, icon('arrowLeft'), 'KEEP REVIEWING'),
      h('button', {
        type: 'button',
        class: 'btn cut-xs',
        dataset: { action: 'mock-submit' },
        onclick: () => finishMock({ timedOut: false })
      }, icon('check'), 'SUBMIT MOCK')
    ));
  } else {
    const isLast = index === total - 1;
    children.push(h('div', { class: 'mock-actions' },
      h('button', {
        type: 'button',
        class: 'btn btn--ghost cut-xs',
        disabled: index === 0,
        onclick: () => navigateMock(-1)
      }, icon('arrowLeft'), 'PREVIOUS'),
      h('button', {
        type: 'button',
        class: 'btn cut-xs',
        dataset: { action: 'mock-next' },
        onclick: () => {
          if (isLast) requestMockSubmit();
          else navigateMock(1);
        }
      }, isLast ? 'FINISH MOCK' : 'NEXT', icon(isLast ? 'check' : 'arrowRight'))
    ));
  }

  const panel = h('section', { class: 'screen-panel' }, children);
  renderPanel(panel, {
    panelId: 'mock',
    title: 'MOCK EXAM',
    status: `MOCK // ${formatClock(seconds)}`,
    footer: 'CLOCK RUNNING. STAY SHARP.'
  }, {
    scrollTop: Boolean(options.scrollTop),
    revealSelector: confirmOpen ? '.mock-actions' : null,
    focusSelector: confirmOpen ? '[data-action="mock-cancel"]' : null
  });

  if (options.centerCurrentChip && !confirmOpen) {
    const chip = document.querySelector('.mock-chip.is-current');
    if (chip && typeof chip.scrollIntoView === 'function') {
      chip.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }
}

function refreshMockStatusUI() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  const mock = session.mock;
  const chips = document.querySelectorAll('.mock-chip');
  for (const chip of chips) {
    const i = Number(chip.dataset.index);
    const answered = hasMockAnswer(mock.answers[i]);
    const current = i === mock.index;
    chip.classList.toggle('is-answered', answered);
    chip.classList.toggle('is-current', current);
    if (current) chip.setAttribute('aria-current', 'step');
    else chip.removeAttribute('aria-current');
    chip.setAttribute('aria-label', `Question ${i + 1}, ${answered ? 'answered' : 'unanswered'}`);
  }
  const label = document.getElementById('mock-answered-label');
  if (label) {
    const answeredCount = mock.answers.filter(hasMockAnswer).length;
    label.textContent = `ANSWERED ${pad2(answeredCount)} / ${pad2(mock.attempts.length)}`;
  }
}

function selectMockOption(optionIndex) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
  const mock = session.mock;
  const attempt = mock.attempts[mock.index];
  if (!attempt || attempt.q.type !== 'mcq') return;
  if (optionIndex < 0 || optionIndex >= attempt.options.length) return;
  mock.answers[mock.index] = optionIndex;
  persistSession();

  const screen = document.getElementById('screen');
  if (!screen) return;
  screen.querySelectorAll('.options .option').forEach((button, i) => {
    const selected = i === optionIndex;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    const indicator = button.querySelector('.option-indicator');
    if (indicator) indicator.replaceChildren(icon(selected ? 'radioOn' : 'radio'));
  });
  refreshMockStatusUI();
  const nextButton = screen.querySelector('[data-action="mock-next"]');
  if (nextButton && typeof nextButton.focus === 'function') nextButton.focus({ preventScroll: true });
}

function navigateMock(delta) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
  const next = session.mock.index + delta;
  if (next < 0 || next >= session.mock.attempts.length) return;
  session.mock.index = next;
  persistSession();
  renderMockQuestion({ scrollTop: true, centerCurrentChip: true });
}

function jumpMock(index) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  if (index < 0 || index >= session.mock.attempts.length) return;
  session.mock.confirmSubmit = false;
  session.mock.index = index;
  persistSession();
  renderMockQuestion({ scrollTop: true, centerCurrentChip: true });
}

function requestMockSubmit() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.finished) return;
  session.mock.confirmSubmit = true;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch (err) {
    console.warn('Could not update the saved mock.', err);
  }
  renderMockQuestion({ scrollTop: false });
}

function cancelMockSubmit() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || !session.mock.confirmSubmit) return;
  session.mock.confirmSubmit = false;
  persistSession();
  renderMockQuestion({ scrollTop: false });
  const nextButton = document.querySelector('[data-action="mock-next"]');
  if (nextButton && typeof nextButton.focus === 'function') nextButton.focus({ preventScroll: true });
}

function finishMock(options = {}) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.finished) return;
  const mock = session.mock;
  mock.finished = true;
  clearMockTimer();

  const results = mock.attempts.map((attempt, index) => makeResult(attempt, mock.answers[index]));
  for (const result of results) {
    if (result.answered) recordAnswer(result.q, result.correct, false);
  }
  saveProgress();

  const unansweredCount = results.filter((result) => !result.answered).length;
  state.session = null;
  persistSession();
  state.lastSummary = {
    courseCode: session.courseCode,
    mode: 'mock',
    results,
    early: false,
    timedOut: Boolean(options.timedOut),
    unansweredCount
  };
  renderResultScreen();
}

function abandonMock() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  if (!window.confirm('Abandon this mock? Your answers will not be saved.')) return;
  session.mock.finished = true;
  clearMockTimer();
  state.session = null;
  persistSession();
  renderModesScreen('MOCK EXAM LEFT // NO ANSWERS OR PROGRESS SAVED.');
}
