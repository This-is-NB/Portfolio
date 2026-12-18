// Browser adaptation of Shimeji-modern conf/Actions.xml and Behavior.xml.
// Original Shimeji copyright Yuki Yamada. See public/Naman_Calm/LICENSE.txt.
export const tickMs = 20;
export const sprite = (frame: number) => `${import.meta.env.BASE_URL}Naman_Calm/shime${frame}.png`;
export const frames = [1,2,3,4,5,6,11,12,13,14,18,19,22,23,24,25,26];

type Action = "stand" | "sit" | "walk" | "run" | "climb" | "hang" | "fall" | "land" | "jump";
export const clamp = (n:number, min:number, max:number) => Math.max(min,Math.min(n,max));
export const floor = () => Math.max(0,innerHeight - 112 - 62);
export const rightEdge = () => Math.max(0,innerWidth - 112);
const ceiling = () => Math.min(70,floor());

export class Shimeji {
  x = 24;
  y = 0;
  vx = 0;
  vy = 0;
  direction = 1;
  frame = 1;
  action: Action = "stand";
  age = 0;
  duration = 0;

  start(action: Action, duration = 0) {
    this.action = action;
    this.age = 0;
    this.duration = duration;
  }

  recall(still = false) {
    this.x = Math.min(24,rightEdge());
    this.y = still ? floor() : ceiling();
    this.direction = 1;
    this.vx = this.vy = 0;
    this.frame = still ? 1 : 4;
    this.start(still ? "stand" : "fall");
  }

  jump() {
    this.vy = -13;
    this.vx = this.direction * 2;
    this.start("jump");
  }

  step() {
    const t = this.age++;
    const edge = rightEdge();
    switch (this.action) {
      case "fall":
      case "jump":
        this.frame = this.vy < 0 ? 22 : 4;
        this.vy = Math.min(this.vy + .54, 22);
        this.x = clamp(this.x + this.vx, 0, edge);
        if (this.x === 0 || this.x === edge) this.vx *= -.35;
        this.y = clamp(this.y + this.vy, ceiling(), floor());
        if (this.y === ceiling()) this.vy = Math.abs(this.vy);
        if (this.y === floor()) {
          this.vx = this.vy = 0;
          this.start("land");
        }
        break;
      case "land":
        this.frame = t < 4 ? 18 : 19;
        if (t >= 7) this.start("stand", 60);
        break;
      case "stand":
      case "sit":
        this.frame = this.action === "stand" ? 1 : t % 160 < 110 ? 11 : 26;
        if (t >= this.duration) {
          if (this.x === edge || this.x === 0) this.direction = this.x === 0 ? 1 : -1;
          else if (Math.random() < .25) this.direction *= -1;
          const stride = Math.min(120, Math.max(24, edge / 6));
          this.start(Math.random() < .25 ? "run" : "walk", stride * (1 + Math.random()*2));
        }
        break;
      case "walk":
      case "run": {
        const running = this.action === "run";
        this.frame = [1,2,1,3][Math.floor(t/(running ? 2 : 6)) % 4];
        this.x = clamp(this.x + this.direction * (running ? 4 : 2), 0, edge);
        if (this.x === edge || this.x === 0) {
          this.start("climb", Math.random() < .4 ? Infinity : 140 + Math.random()*180);
        } else if (t >= this.duration) {
          this.start(Math.random() < .5 ? "sit" : "stand", 80 + Math.random()*140);
        }
        break;
      }
      case "climb":
      case "hang": {
        const climbing = this.action === "climb";
        const phase = t % 56;
        const index = Math.floor(phase / 28)*4 + Math.max(0, Math.floor((phase%28 - 12)/4));
        this.frame = (climbing ? [14,14,12,13,13,13,12,14] : [25,25,23,24,24,24,23,25])[index];
        const speed = phase%28 < 16 ? 0 : phase < 28 ? 1 : 2;
        if (climbing) this.y = Math.max(ceiling(), this.y - speed);
        else this.x = clamp(this.x + this.direction * speed, 0, edge);
        if (climbing && this.y === ceiling()) {
          this.direction *= -1;
          this.start("hang", 180);
        } else if (t >= this.duration) {
          if (climbing) this.direction *= -1;
          this.vx = this.direction * 2;
          this.vy = 0;
          this.start("fall");
        }
      }
    }
  }
}
