import { hub, register } from '../core/hub.js';
import { PI, floor } from '../core/network.js';
import { T } from './world.js';
register({ get motorAtlas() { return motorAtlas }, set motorAtlas(v) { motorAtlas = v }, get motorSheet() { return motorSheet } });

// Four interchangeable sets of hubs, lenses, headlamps and plate artwork.
// All static vehicles use this single sheet, including the distant versions.
function motorAtlas() {
  const size = 256, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * 4;
  const c = canvas.getContext('2d');
  function fill(color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h)
  }
  function gradient(y, h, ...colors) {
    const p = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => p.addColorStop(i / (colors.length - 1), v));
    return p
  }
  function circle(x, y, r, color, width = 0) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke()
    } else {
      c.fillStyle = color;
      c.fill()
    }
  }
  for (let i = 0; i < 16; i++) {
    const v = i % 4;
    c.save();
    c.translate(v * size, floor(i / 4) * size);
    c.beginPath();
    c.rect(0, 0, size, size);
    c.clip();
    fill('#111418', 0, 0, 256, 256);
    if (i < 4) {
      c.translate(128, 128);
      const sidewall = c.createRadialGradient(0, 0, 79, 0, 0, 128);
      ['#191c1f', '#484846', '#2d3034', '#292c2e', '#15171a'].forEach((col, j) =>
        sidewall.addColorStop(j * .25, col));
      circle(0, 0, 128, sidewall);
      for (const r of [90, 93, 106, 118, 121]) circle(0, 0, r, '#191b1d', 1.8);
      for (let j = 0; j < 80; j++) {
        c.rotate(PI / 40);
        fill('#0707076b', -1.5, 120, 4, 8);
        if (j % 7 < 4) fill('#77787861', -2, 97, 3, 5)
      }
      const chrome = gradient(-80, 160, '#f7fbff', '#7d888c', '#525253', '#eeeeea');
      const spoke = gradient(-80, 146, '#e1eaec', '#8e9291', '#6a6e6f', '#b9bdbb');
      const radius = [81, 87, 86, 76][v];
      circle(0, 0, radius + 1, chrome);
      circle(0, 0, radius - 5, '#14181d');
      circle(0, 0, 64, '#484947');
      for (let r = 43; r < 66; r += 5) circle(0, 0, r, '#656767', 1.25);
      fill(v === 1 ? '#a23524' : '#3a3937', 43, -22, 16, 44);
      const count = [7, 5, 10, 6][v];
      for (let j = 0; j < count; j++) {
        c.rotate(2 * PI / count);
        for (const side of (v === 1 || v === 3 ? [-1, 1] : [1])) {
          c.save();
          c.rotate(v % 2 ? side * .11 : 0);
          const w = [8, 6, 5, 9][v];
          c.beginPath();
          c.moveTo(-w * 1.35, -8);
          c.lineTo(-w, -radius + 4);
          c.lineTo(w, -radius + 4);
          c.lineTo(w * 1.35, -8);
          c.fillStyle = spoke;
          c.fill();
          fill('#dedfdc', -w, -radius + 4, 2.5, radius - 29);
          fill('#4d555b', w - 3, -radius + 4, 3, radius - 29);
          c.restore()
        }
      }
      circle(0, 0, 26, chrome);
      for (let j = 0; j < 5; j++) {
        c.rotate(2 * PI / 5);
        circle(0, 17.5, 4.1, '#303235');
        circle(0, 17.5, 2.2, '#c3c6c7')
      }
      circle(0, 0, 10.3, '#34393e');
      circle(0, 0, 8, '#b7b7b5', 1.45)
    } else if (i < 8) {
      fill(gradient(0, 256, '#390b13','#9b1522','#4a1018','#761720','#3d0c19'), 4, 5, 248, 246);
      for (let j = 7; j < 248; j += 6) fill('#ffc7aa33', 8, j, 240, 2);
      const lens = gradient(31, 116, '#ff764e','#bf091a','#fb2311','#ff7047');
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(20, v === 0 ? 138 : 158);
      c.lineTo(22, 41);
      c.lineTo(227, 41);
      c.lineTo(227, v === 1 ? 194 : 130);
      if (v !== 1) c.lineTo(48, 143);
      c.strokeStyle = lens;
      c.lineWidth = 26;
      c.stroke();
      c.strokeStyle = '#ff927678';
      c.lineWidth = 6;
      c.stroke();
      fill(gradient(166, 48, '#5e5e5e','#f5edde','#99989a'), 34, 166, v === 2 ? 80 : 137, 47);
      for (let j = 0; j < 21; j++) {
        fill('#ff785b77', 30 + 9 * j, 85, 5, 19);
        fill('#ff999743', 28 + 9 * j, 160, 3, 58)
      }
    } else if (i < 11) {
      fill(gradient(0, 256, '#1b2024','#aebac3','#444751','#dfe7ea','#181d26'), 3, 6, 250, 244);
      for (const x of [70, 165]) {
        c.save();
        c.translate(x, 128);
        c.scale(.72, 1.32);
        circle(0, 0, 61, gradient(-55, 110, '#c8c8c8','#151c26','#d6e0e9'));
        circle(0, 0, 46, '#48545f');
        circle(0, 0, 32, '#303f51');
        circle(0, -8, 23, '#8a99a3');
        circle(-9, -15, 11, '#eff9ff');
        c.restore()
      }
      fill('#db853a', 218, 48, 21, 161);
      fill('#dcedfc', 8, 29, 208, 17);
      if (v !== 0) fill('#fffdfa', 47, 186, 183, 15)
    } else if (i === 11) {
      for (let y = 0; y < 256; y += 14)
        fill(gradient(y, 10, '#7b8287','#313537','#18191b'), 2, y, 252, 12);
      for (let x = 0; x < 256; x += 16) fill('#090c0e80', x, 0, 2, 256);
      fill('#d4dbdf', 0, 7, 256, 5);
      fill('#8a8e8d', 0, 241, 256, 6)
    } else {
      fill('#dbdcd8', 3, 9, 250, 238);
      fill('#1e468b', 5, 10, 23, 235);
      c.scale(1, 4);
      c.fillStyle = '#fafcfb';
      c.font = 'bold 22px Arial';
      c.fillText('E', 9, 51);
      c.fillStyle = '#efd27f';
      c.font = '14px Arial';
      c.fillText('✶', 11, 24);
      c.fillStyle = '#12151a';
      c.font = 'bold 48px Arial';
      c.fillText(['3046 BHL','7923 LDT','4861 KJP','6512 JTM'][v], 33, 50, 215)
    }
    c.restore()
  }
  const sheet = new T.CanvasTexture(canvas);
  sheet.flipY = false;
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.anisotropy = 4;
  return sheet
}
const motorSheet = motorAtlas();

export { motorAtlas, motorSheet };
