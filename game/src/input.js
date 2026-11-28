import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';

export class InputController {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.jumpPressed = false;
    this.dashPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.mouseX = CANVAS_WIDTH * 0.65;
    this.mouseY = CANVAS_HEIGHT * 0.45;
    this.mouseDown = false;
    this.throwClicked = false;
    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'KeyW' || code === 'ArrowUp') this.jumpPressed = true;
        if (code === 'Space') this.dashPressed = true;
        if (code === 'KeyP' || code === 'Escape') this.pausePressed = true;
        if (code === 'KeyM') this.mutePressed = true;
      }
      this.keys.add(code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      this.updateMousePosition(e);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.updateMousePosition(e);
      this.mouseDown = true;
      this.throwClicked = true;
    });

    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
  }

  updateMousePosition(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.mouseX = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    this.mouseY = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
  }

  isLeftHeld() {
    return this.keys.has('KeyA') || this.keys.has('ArrowLeft');
  }

  isRightHeld() {
    return this.keys.has('KeyD') || this.keys.has('ArrowRight');
  }

  isDuckHeld() {
    return (
      this.keys.has('KeyS') ||
      this.keys.has('ArrowDown') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight')
    );
  }

  consumeFrameEdges() {
    const edges = {
      jump: this.jumpPressed,
      dash: this.dashPressed,
      pause: this.pausePressed,
      mute: this.mutePressed,
      throwDecoy: this.throwClicked,
    };
    this.jumpPressed = false;
    this.dashPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.throwClicked = false;
    return edges;
  }
}
