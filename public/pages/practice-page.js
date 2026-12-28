'use strict';

const PRACTICE_MODE_META = {
  practice: {
    label: 'PRACTICE',
    index: '03_PRACTICE',
    title: 'PRACTICE',
    glyph: 'repeat',
    status: 'PRACTICE // ACTIVE',
    footer: 'READ. DECIDE. LEARN.'
  },
  missed: {
    label: 'MISSED ONLY',
    index: '03_MISSED',
    title: 'MISSED ONLY',
    glyph: 'flag',
    status: 'MISSED // ACTIVE',
    footer: 'RECLAIM THE MISS. LOCK IT IN.'
  }
};

function renderPracticeQuestion(options = {}) {
  const session = state.session;
  if (!session || session.mode === 'mock' || !session.current) return;
  const meta = PRACTICE_MODE_META[session.mode];
  if (!meta) return;

  const course = getCurrentCourse();
  const courseCode = session.courseCode || (course ? course.code : 'COURSE');
  const attempt = session.current;
  const question = attempt.q;
  const feedback = session.feedback;
  const progress = practiceProgress();

  const endButton = h('button', {
    type: 'button',
    class: 'micro-button',
    'aria-label': 'End session and view results',
    onclick: endPracticeSession
  }, icon('x'), 'END SESSION');

  const head = buildScreenHead({
    index: meta.index,
    title: meta.title,
    subtitle: `${courseCode} // ${course ? course.title : 'COURSE BANK'}`,
    glyph: meta.glyph,
    action: endButton
  });

  const questionHeader = h('div', { class: 'question-header' },
    h('div', { class: 'progress-meta' },
      h('span', { class: 'progress-label' }, `QUESTION ${pad2(progress.number)} / ${pad2(progress.total)}`),
      h('span', { class: 'progress-mode' }, `${meta.label} // ${courseCode}`)
    ),
    buildSegmentedMeter(progress.total, progress.number, `Question ${progress.number} of ${progress.total}`)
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

  const answerArea = question.type === 'mcq'
    ? h('div', { class: 'options' },
      attempt.options.map((option, index) => buildPracticeOption(option, index, feedback))
    )
    : buildPracticeFill(question, feedback);

  const questionPanel = h('div', { class: 'question-panel' },
    tags,
    h('h2', { class: 'question-title' }, question.question),
    answerArea,
    question.source ? buildSourceLine(question.source) : null
  );

  const panelChildren = [
    head,
    buildStorageWarning(),
    questionHeader,
    questionPanel
  ];

  if (feedback) {
    panelChildren.push(buildFeedback(question, feedback, { requeue: true }));
    const willFinish = feedback.correct && session.queue.length === 0;
    panelChildren.push(h('div', { class: 'question-actions' },
      h('button', {
        type: 'button',
        class: 'btn cut-xs',
        dataset: { action: 'next' },
        onclick: nextPractice
      },
        willFinish ? 'VIEW RESULT' : 'NEXT QUESTION',
        icon(willFinish ? 'check' : 'arrowRight')
      )
    ));
  }

  const panel = h('section', { class: 'screen-panel' }, panelChildren);

  renderPanel(panel, {
    panelId: 'question',
    title: meta.title,
    status: meta.status,
    footer: meta.footer
  }, {
    scrollTop: Boolean(options.scrollTop),
    revealSelector: feedback ? '.feedback-panel' : null,
    focusSelector: feedback ? '[data-action="next"]' : null
  });
}

function answerPractice(value) {
  const session = state.session;
  if (!session || session.mode === 'mock' || !session.current || session.feedback) return;
  const result = makeResult(session.current, value);
  if (!result.answered) return;
  session.results.push(result);
  recordAnswer(result.q, result.correct, true);
  session.feedback = result;
  persistSession();
  renderPracticeQuestion();
}

function nextPractice() {
  const session = state.session;
  if (!session || session.mode === 'mock' || !session.feedback) return;

  if (!session.feedback.correct) {
    const requeueAt = Math.min(REQUEUE_GAP, session.queue.length);
    session.queue.splice(requeueAt, 0, prepareAttempt(session.feedback.q));
  }

  session.feedback = null;
  session.current = null;
  if (session.queue.length === 0) {
    finishPracticeSession(false);
    return;
  }
  session.current = session.queue.shift();
  persistSession();
  renderPracticeQuestion({ scrollTop: true });
}

function endPracticeSession() {
  const session = state.session;
  if (!session || session.mode === 'mock') return;
  if (session.results.length === 0) {
    state.session = null;
    persistSession();
    renderModesScreen('SESSION ENDED // NO ANSWERS RECORDED.');
    return;
  }
  finishPracticeSession(true);
}
