/**
 * Step-queue animation engine.
 *
 * Usage:
 *   const anim = new Animator(renderFn, { stepBtn, playBtn, speedSlider });
 *   anim.run(snapshotArray);   // loads and shows step 0
 *   anim.destroy();            // call on page teardown
 */
export class Animator {
  constructor(renderFn, controls = {}) {
    this._render = renderFn;
    this._steps = [];
    this._idx = 0;
    this._playing = false;
    this._timer = null;

    this._stepBtn   = controls.stepBtn;
    this._playBtn   = controls.playBtn;
    this._speedSlider = controls.speedSlider;

    if (this._stepBtn) this._stepBtn.addEventListener('click', () => this.step());
    if (this._playBtn) this._playBtn.addEventListener('click', () => this.togglePlay());
  }

  get speed() {
    return this._speedSlider ? parseInt(this._speedSlider.value, 10) : 600;
  }

  /** Load a new snapshot array and render the first frame. */
  run(steps) {
    this.pause();
    this._steps = steps;
    this._idx = 0;
    this._renderCurrent();
    this._updateButtons();
  }

  step() {
    if (this._idx < this._steps.length - 1) {
      this._idx++;
      this._renderCurrent();
      this._updateButtons();
    } else {
      this.pause();
    }
  }

  togglePlay() {
    this._playing ? this.pause() : this.play();
  }

  play() {
    if (this._playing) return;
    this._playing = true;
    if (this._playBtn) this._playBtn.textContent = '⏸ Pause';
    this._tick();
  }

  pause() {
    this._playing = false;
    clearTimeout(this._timer);
    if (this._playBtn) this._playBtn.textContent = '▶ Play';
  }

  _tick() {
    if (!this._playing) return;
    if (this._idx >= this._steps.length - 1) { this.pause(); return; }
    this._idx++;
    this._renderCurrent();
    this._updateButtons();
    this._timer = setTimeout(() => this._tick(), this.speed);
  }

  _renderCurrent() {
    if (this._steps.length > 0) this._render(this._steps[this._idx], this._idx);
  }

  _updateButtons() {
    const done = this._idx >= this._steps.length - 1;
    if (this._stepBtn) this._stepBtn.disabled = done;
  }

  destroy() {
    this.pause();
    if (this._stepBtn) this._stepBtn.replaceWith(this._stepBtn.cloneNode(true));
    if (this._playBtn) this._playBtn.replaceWith(this._playBtn.cloneNode(true));
  }
}
