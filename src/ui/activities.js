/**
 * Activity overlay: renders every exercise type, gives immediate correction
 * and reports each attempt back to the mission or practice session.
 */
import { iconSvg } from './icons.js';
import { checkAnswer, SKILL_INFO } from '../content/schema.js';
import { shuffle } from '../core/util.js';

export function h(tag, props = null, ...children) {
  const node = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key === 'dataset') Object.assign(node.dataset, value);
      else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key === 'style') node.setAttribute('style', value);
      else if (key in node) node[key] = value;
      else node.setAttribute(key, value);
    }
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export class ActivityRunner {
  constructor({ overlay, elements, audio, getSettings, onQuitRequest, syncRoot }) {
    this.overlay = overlay;
    this.els = elements;
    this.audio = audio;
    this.getSettings = getSettings || (() => ({}));
    this.onQuitRequest = onQuitRequest || (() => {});
    this.syncRoot = syncRoot || (() => {});
    this.timers = [];
    this.els.quit?.addEventListener('click', () => this.requestQuit());
  }

  get isOpen() { return !this.overlay.hidden; }

  requestQuit() {
    if (this.config?.noQuit) return;
    const handler = this.config?.onQuit || this.onQuitRequest;
    handler?.();
  }

  open(config) {
    // A caller can hand over an empty or malformed list: fail visibly and
    // cheaply instead of throwing in the middle of rendering.
    const items = (config?.items || []).filter((item) => item && item.id && item.type);
    if (!items.length) {
      this.overlay.hidden = true;
      this.syncRoot();
      config?.onFinish?.({ answers: [], correct: 0, total: 0, percent: null });
      return;
    }
    this.config = { ...config, items };
    this.index = 0;
    this.answers = [];
    this.phase = 'question';
    this.outOfHearts = false;
    this.overlay.hidden = false;
    if (this.els.quit) this.els.quit.hidden = Boolean(config.noQuit);
    if (this.els.hearts) {
      this.els.hearts.hidden = !config.hearts;
      if (config.hearts) this.renderHearts(config.getHearts?.());
    }
    this.syncRoot();
    this.isFinal = Boolean(this.config.final);
    this.els.panel?.classList.toggle('is-final', this.isFinal);
    this.els.kicker.textContent = this.config.kicker || '';
    this.els.title.textContent = this.config.title || 'Activity';
    this.els.icon.textContent = this.config.icon || (SKILL_INFO[this.config.skill]?.icon ?? '★');
    this.els.skill.textContent = SKILL_INFO[this.config.skill]?.name || this.config.skill || '';
    this.audio.play('open');
    this.renderItem();
  }

  close() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
    this.overlay.hidden = true;
    if (this.els.quit) this.els.quit.hidden = false;
    if (this.els.hearts) this.els.hearts.hidden = true;
    this._renderedHearts = null;
    this.config = null;
    this.syncRoot();
  }

  renderHearts(state) {
    const el = this.els.hearts;
    if (!el || !state) return;
    const left = Math.max(0, Number(state.left) || 0);
    const max = Math.max(left, Number(state.max) || 5);
    const previous = this._renderedHearts;
    el.hidden = false;
    el.textContent = '♥'.repeat(left) + '♡'.repeat(max - left);
    el.setAttribute('aria-label', `${left} of ${max} hearts left`);
    el.classList.toggle('is-empty', left <= 0);
    if (previous != null && left < previous) {
      el.classList.remove('is-hit');
      void el.offsetWidth;
      el.classList.add('is-hit');
      this.later(() => el.classList.remove('is-hit'), 520);
    }
    this._renderedHearts = left;
  }

  later(fn, ms) {
    const id = setTimeout(fn, ms);
    this.timers.push(id);
    return id;
  }

  renderItem() {
    const { items, skill } = this.config;
    const item = items[this.index];
    this.item = item;
    this.phase = 'question';
    this.answered = false;

    this.els.counter.textContent = `${this.index + 1} / ${items.length}`;
    this.els.skill.textContent = SKILL_INFO[item.skill || skill]?.name || skill;
    this.els.body.replaceChildren();
    this.els.foot.replaceChildren();
    this.els.body.scrollTop = 0;

    if (item.objective) {
      this.els.body.append(h('div', { class: 'objective' }, h('strong', { text: 'Objective' }), item.objective));
    }
    if (item.instruction) {
      this.els.body.append(h('p', { class: 'micro muted', text: item.instruction }));
    }
    if (item.passage) {
      this.els.body.append(h('div', { class: 'passage' },
        h('strong', { class: 'passage-title', text: item.passage.title || 'Text' }),
        item.passage.text,
      ));
    }
    const promptId = `activity-prompt-${this.index + 1}`;
    if (item.prompt) this.els.body.append(h('p', { class: 'question-text', id: promptId, text: item.prompt }));

    switch (item.type) {
      case 'choice': this.renderChoice(item); break;
      case 'match': this.renderMatch(item); break;
      case 'order': this.renderOrder(item); break;
      case 'short': this.renderShort(item); break;
      default: this.renderFallback(item); break;
    }
    const firstControl = this.els.body.querySelector('button:not([disabled]), input:not([disabled])');
    if (item.prompt) {
      this.els.body.querySelectorAll('button, input').forEach((control) => {
        control.setAttribute('aria-describedby', promptId);
      });
    }
    firstControl?.focus({ preventScroll: true });
  }

  /* --------------------------------------------------------------- choice */
  renderChoice(item) {
    const optionWrap = h('div', { class: 'options' });
    const buttons = item.options.map((option, i) => h('button', {
      class: 'option-btn',
      type: 'button',
      onclick: () => this.submitChoice(item, i, buttons),
    }, h('span', { class: 'opt-key', text: LETTERS[i] ?? String(i + 1) }), h('span', { text: option })));
    buttons.forEach((b) => optionWrap.append(b));
    this.els.body.append(optionWrap);
    this.optionButtons = buttons;
    this.setFootButton('Choose an answer', null, true);
  }

  submitChoice(item, index, buttons) {
    if (this.answered) return;
    this.answered = true;
    const { correct } = checkAnswer(item, index);
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (this.config.silent) {
        if (i === index) b.classList.add('is-picked');
      } else if (i === item.answer) {
        b.classList.add('is-correct');
      } else if (i === index) {
        b.classList.add('is-wrong');
      }
    });
    this.finishAnswer(item, correct, index);
  }

  /* ---------------------------------------------------------------- match */
  renderMatch(item) {
    const words = shuffle(item.pairs.map((p) => p.term));
    const pictures = shuffle(item.pairs.map((p) => p.icon));
    this.matchState = { selected: null, matched: new Set(), pairings: [], mistakes: 0 };
    this.matchHint = null;

    const wordCol = h('div', { role: 'group', 'aria-label': 'Words to match', style: 'display:grid;gap:8px' });
    const picCol = h('div', { role: 'group', 'aria-label': 'Pictures to match', style: 'display:grid;gap:8px' });

    for (const word of words) {
      const cell = h('button', { class: 'match-cell', type: 'button', dataset: { term: word }, 'aria-pressed': 'false' },
        h('span', { text: word }));
      cell.addEventListener('click', () => this.selectWord(word, cell));
      wordCol.append(cell);
    }
    for (const icon of pictures) {
      const symbol = h('span', { class: 'match-icon', 'aria-hidden': 'true' });
      symbol.innerHTML = iconSvg(icon);
      const term = item.pairs.find((pair) => pair.icon === icon)?.term || 'item';
      const cell = h('button', { class: 'match-cell', type: 'button', dataset: { icon }, 'aria-label': `Picture of ${term}`, 'aria-pressed': 'false' }, symbol);
      cell.addEventListener('click', () => this.selectPicture(icon, cell));
      picCol.append(cell);
    }

    this.els.body.append(h('div', { class: 'match-grid' }, wordCol, picCol));
    this.matchWordCells = [...wordCol.children];
    this.matchPicCells = [...picCol.children];
    this.setFootButton('Match every word', null, true);
  }

  selectWord(word, cell) {
    if (this.answered || this.matchState.matched.has(word)) return;
    this.matchState.selected = { word, cell };
    this.matchWordCells.forEach((c) => {
      const selected = c === cell;
      c.classList.toggle('is-selected', selected);
      c.setAttribute('aria-pressed', String(selected));
    });
    this.audio.play('select');
    this.refreshMatchFoot();
  }

  selectPicture(icon, cell) {
    if (this.answered || cell.classList.contains('is-done')) return;
    const selected = this.matchState.selected;
    if (!selected) {
      if (!this.matchHint) {
        this.matchHint = h('p', { class: 'micro muted', role: 'status', 'aria-live': 'polite', text: 'Choose a word first, then its picture.' });
        this.els.body.append(this.matchHint);
      }
      this.matchHint.hidden = false;
      this.audio.play('select');
      return;
    }
    if (this.matchHint) this.matchHint.hidden = true;
    const pair = this.item.pairs.find((p) => p.term === selected.word);
    const good = Boolean(pair && pair.icon === icon);

    if (this.config.silent) {
      this.matchState.matched.add(selected.word);
      this.matchState.pairings.push({ term: selected.word, icon, correct: good });
      if (!good) this.matchState.mistakes += 1;
      selected.cell.classList.remove('is-selected');
      selected.cell.classList.add('is-done');
      selected.cell.disabled = true;
      selected.cell.setAttribute('aria-pressed', 'true');
      cell.classList.add('is-done');
      cell.disabled = true;
      cell.setAttribute('aria-pressed', 'true');
      this.matchState.selected = null;
      this.audio.play('select');
      if (this.matchState.matched.size === this.item.pairs.length) {
        this.answered = true;
        this.finishAnswer(this.item, this.matchState.mistakes === 0, [...this.matchState.pairings], {
          prefix: 'Answers recorded.',
        });
        return;
      }
      this.refreshMatchFoot();
      return;
    }

    if (good) {
      this.matchState.matched.add(selected.word);
      selected.cell.classList.remove('is-selected');
      selected.cell.classList.add('is-done');
      selected.cell.disabled = true;
      selected.cell.setAttribute('aria-pressed', 'true');
      cell.classList.add('is-done');
      cell.disabled = true;
      cell.setAttribute('aria-pressed', 'true');
      this.matchState.selected = null;
      this.audio.play('correct');
      if (this.matchState.matched.size === this.item.pairs.length) {
        const correct = this.matchState.mistakes === 0;
        this.answered = true;
        this.finishAnswer(this.item, correct, [...this.matchState.matched], {
          prefix: correct ? 'Every word matched correctly.' : `Matched with ${this.matchState.mistakes} mistake${this.matchState.mistakes > 1 ? 's' : ''}.`,
        });
        return;
      }
      this.refreshMatchFoot();
    } else {
      this.matchState.mistakes += 1;
      this.audio.play('wrong');
      cell.classList.add('is-wrong');
      this.later(() => cell.classList.remove('is-wrong'), 420);
      if (!this.matchHint) {
        this.matchHint = h('p', { class: 'micro muted', role: 'status', 'aria-live': 'polite' });
        this.els.body.append(this.matchHint);
      }
      this.matchHint.textContent = 'That picture does not match. Try another.';
      this.matchHint.hidden = false;
    }
  }

  refreshMatchFoot() {
    const total = this.item.pairs.length;
    const done = this.matchState.matched.size;
    this.setFootButton(`Matched ${done} / ${total}`, null, true);
  }

  /* ---------------------------------------------------------------- order */
  renderOrder(item) {
    this.orderPicked = [];
    this.orderBank = shuffle(item.words);
    this.els.body.append(h('p', { class: 'micro muted', text: 'Tap words to add them. Tap a word in your sentence to remove it.' }));
    this.answerLine = h('div', { class: 'answer-line', 'aria-live': 'polite' });
    this.bankLine = h('div', { class: 'word-bank' });
    this.els.body.append(this.answerLine, this.bankLine);
    this.drawOrderLines();
    this.els.foot.replaceChildren();
    this.orderCheck = h('button', { class: 'btn btn-primary', type: 'button', disabled: true, onclick: () => this.submitOrder() }, 'Check sentence');
    this.els.foot.append(this.orderCheck);
  }

  drawOrderLines() {
    this.answerLine.replaceChildren();
    if (!this.orderPicked.length) {
      this.answerLine.append(h('span', { class: 'micro muted', text: 'Your sentence will appear here…' }));
    }
    this.orderPicked.forEach((word, i) => {
      this.answerLine.append(h('button', {
        class: 'word-chip', type: 'button', onclick: () => {
          if (this.answered) return;
          const removedWord = this.orderPicked[i];
          this.orderPicked.splice(i, 1);
          this.drawOrderLines();
          const replacement = [...this.bankLine.querySelectorAll('.word-chip')]
            .find((chip) => chip.dataset.word === removedWord && !chip.disabled);
          replacement?.focus({ preventScroll: true });
          this.audio.play('click');
        },
        dataset: { selectedIndex: String(i) },
      }, word));
    });
    this.bankLine.replaceChildren();
    this.orderBank.forEach((word) => {
      const chip = h('button', {
        class: 'word-chip', type: 'button', dataset: { word },
        disabled: this.answered || this.pickCount(word) >= this.count(word),
        onclick: () => {
          if (this.answered) return;
          this.orderPicked.push(word);
          this.drawOrderLines();
          this.answerLine.lastElementChild?.focus({ preventScroll: true });
          this.audio.play('click');
        },
      }, word);
      this.bankLine.append(chip);
    });
    if (this.orderCheck) this.orderCheck.disabled = this.orderPicked.length !== this.item.words.length;
  }

  count(word) {
    return this.item.words.filter((w) => w === word).length;
  }

  pickCount(word) {
    return this.orderPicked.filter((w) => w === word).length;
  }

  submitOrder() {
    if (this.answered) return;
    const { correct, expected } = checkAnswer(this.item, this.orderPicked);
    this.answered = true;
    this.orderCheck.disabled = true;
    this.finishAnswer(this.item, correct, [...this.orderPicked], {
      expected: correct ? null : expected,
    });
  }

  /* ---------------------------------------------------------------- short */
  renderShort(item) {
    const input = h('input', {
      type: 'text',
      class: 'answer-input',
      placeholder: 'Write your answer in English',
      autocomplete: 'off',
      spellcheck: 'false',
    });
    this.shortInput = input;
    this.els.body.append(input);
    this.els.foot.replaceChildren();
    this.shortCheck = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => this.submitShort() }, 'Check answer');
    this.els.foot.append(this.shortCheck);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.submitShort();
    });
    input.focus();
  }

  submitShort() {
    if (this.answered) return;
    const value = this.shortInput?.value || '';
    if (!value.trim()) return;
    const { correct, expected } = checkAnswer(this.item, value);
    this.answered = true;
    this.finishAnswer(this.item, correct, value, { expected: correct ? null : expected });
  }

  /* -------------------------------------------------------------- fallback */
  renderFallback(item) {
    this.els.body.append(h('p', { class: 'muted', text: 'This exercise type is not available in this version.' }));
    this.setFootButton('Skip', () => this.finishAnswer(item, null, null, { participation: true }));
  }

  /* ---------------------------------------------------------------- shared */
  setFootButton(label, onClick, disabled = false) {
    this.els.foot.replaceChildren();
    this.primaryBtn = h('button', {
      class: 'btn btn-primary', type: 'button', disabled,
      onclick: onClick,
    }, label);
    this.els.foot.append(this.primaryBtn);
  }

  finishAnswer(item, correct, response, extra = {}) {
    const good = correct === true;
    const silent = Boolean(this.config.silent);
    this.audio.play(silent ? 'pickup' : good ? 'correct' : correct === false ? 'wrong' : 'pickup');
    this.lastAnswer = { item, correct, response };
    this.answers.push(this.lastAnswer);
    if (silent) {
      this.els.body.append(h('div', { class: 'feedback is-neutral', role: 'status', 'aria-live': 'polite' },
        h('strong', { text: 'Answer recorded' }),
        h('p', { class: 'micro muted', text: 'Corrections appear in the final dashboard.' }),
      ));
    } else {
      this.els.body.append(h('div', { class: `feedback ${good ? 'is-good' : correct === false ? 'is-bad' : ''}`, role: 'status', 'aria-live': 'polite' },
        h('strong', { text: extra.participation ? 'Recorded' : good ? 'Correct' : 'Not quite' }),
        extra.prefix ? h('p', { text: extra.prefix }) : null,
        extra.expected ? h('p', { class: 'why', text: `Model answer: ${extra.expected}` }) : null,
        h('p', { class: 'why', text: item.explanation || '' }),
        item.skill === 'culture' && (item.note || item.region)
          ? h('p', { class: 'source-note', text: [item.region && `Region: ${item.region}`, item.note && `Source note: ${item.note}`].filter(Boolean).join(' · ') })
          : null,
      ));
    }
    this.els.body.scrollTop = this.els.body.scrollHeight;
    this.config.onAnswer?.(this.lastAnswer);
    let outOfHearts = false;
    if (this.config.hearts && correct === false) {
      const state = this.config.onHeartLoss?.(this.lastAnswer) || this.config.getHearts?.();
      this.renderHearts(state);
      outOfHearts = Boolean(state && state.left <= 0);
    }
    this.outOfHearts = outOfHearts;
    const isLast = this.index >= this.config.items.length - 1;
    this.els.foot.replaceChildren();
    const continueButton = h('button', {
      class: 'btn btn-primary', type: 'button',
      onclick: () => this.advance(),
    }, outOfHearts ? 'Out of hearts — see results' : isLast ? (this.config.finishLabel || 'See results') : 'Continue ▸');
    this.els.foot.append(continueButton);
    continueButton.focus({ preventScroll: true });
    this.lastWasGood = good;
    this.primaryBtn = null;
  }

  advance() {
    if (this.outOfHearts) {
      const cfg = this.config;
      const summary = { ...this.summarise(), outOfHearts: true };
      this.close();
      cfg.onFinish?.(summary);
      return;
    }
    if (this.index >= this.config.items.length - 1) {
      const cfg = this.config;
      const summary = this.summarise();
      this.close();
      cfg.onFinish?.(summary);
      return;
    }
    this.index += 1;
    this.renderItem();
  }

  summarise() {
    const graded = this.answers.filter((a) => a.correct !== null);
    const correct = graded.filter((a) => a.correct).length;
    return {
      answers: [...this.answers],
      correct,
      total: graded.length,
      percent: graded.length ? Math.round((correct / graded.length) * 100) : null,
    };
  }
}
