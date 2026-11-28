export class AssetLoader {
  constructor() {
    this.images = new Map();
    this.ready = false;
  }

  async loadAll() {
    const manifest = {
      barnyard: 'assets/bg-barnyard.jpg',
      kitchen: 'assets/bg-kitchen.jpg',
      sanctuary: 'assets/bg-sanctuary.jpg',
    };

    const tasks = Object.entries(manifest).map(
      ([key, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            this.images.set(key, img);
            resolve();
          };
          img.onerror = () => {
            resolve();
          };
          img.src = src;
        }),
    );

    await Promise.all(tasks);
    this.ready = true;
  }

  get(key) {
    return this.images.get(key) ?? null;
  }
}
