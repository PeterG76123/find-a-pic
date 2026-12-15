// Level 1: a cut-away office tower. Three floors, a rooftop and the street outside.
import { Scene } from '../scene.js';
import { COL, INK, rect, line, tint, circle, fs } from '../art.js';

export const W = 2800, H = 1560;
const F0 = 1400, F1 = 1060, F2 = 720, ROOM = 320, ROOF = 370;

export const officeLevel = {
  id: 'office',
  name: 'Office Tower',
  blurb: 'Three busy floors, a rooftop and the street outside.',
  targets: ['stapler', 'pen', 'keyboard', 'scissors', 'mug'],
  perType: 20,
  build,
};

const DECOYS = ['paperCup', 'tapeDispenser', 'calculator', 'pencil', 'ruler', 'paperStack', 'book',
  'deskPhone', 'computerMouse', 'stickyNotes', 'envelope', 'folder', 'clipboard', 'glueStick',
  'apple', 'banana', 'smallPlant'];

function build(seed) {
  const sc = new Scene(W, H);

  // ------------------------------------------------------------ sky & background
  sc.custom([0, 0, W, H], (c) => { rect(c, 0, 0, W, H, '#bfe6ff', 0); });
  sc.put('sun', 2610, 250);
  [[520, 180, 3], [1180, 130, 7], [1860, 200, 11], [2330, 120, 5], [140, 320, 9], [2700, 520, 13]]
    .forEach(([x, y, s]) => sc.put('cloud', x, y, { seed: s }));
  sc.put('balloon', 240, 1000, { pi: 0 });
  sc.put('balloon', 2560, 690, { pi: 1, s: 0.6 });
  [[900, 250], [930, 230], [1500, 290], [2080, 320], [2110, 300]].forEach(([x, y]) => sc.put('bird', x, y));

  const skyline = [[0, 120, 640, '#c9d4ea'], [110, 140, 840, '#d7cdea'], [240, 110, 560, '#cde3e0'],
    [2450, 130, 720, '#d7cdea'], [2570, 120, 520, '#c9d4ea'], [2680, 120, 900, '#cde3e0']];
  for (const [x, w, h, col] of skyline) {
    sc.custom([x - 3, F0 - h - 3, x + w + 3, F0], (c) => {
      rect(c, x, F0 - h, w, h, col, 2);
      c.beginPath();
      for (let yy = F0 - h + 20; yy < F0 - 30; yy += 34) for (let xx = x + 14; xx < x + w - 20; xx += 26) c.rect(xx, yy, 12, 18);
      fs(c, tint(col, 0.55), 1);
    });
  }
  sc.put('tree', 170, 1420, { pi: 0 });
  sc.put('tree', 2650, 1420, { pi: 1, seed: 99 });

  // ------------------------------------------------------------ rooms
  const rooms = [
    [380, 600, F2, '#e2e2e6', 'plain'], [620, 1450, F2, '#f7e3b5', 'wainscot'], [1470, 2420, F2, '#cfe9d9', 'stripes'],
    [380, 600, F1, '#e2e2e6', 'plain'], [620, 1830, F1, '#d7e7f7', 'stripes'], [1850, 2420, F1, '#fde3c9', 'dots'],
    [380, 600, F0, '#e2e2e6', 'plain'], [620, 1350, F0, '#e9e3d7', 'plain'], [1370, 2420, F0, '#f6d6de', 'dots'],
  ];
  for (const [x0, x1, F, col, pat] of rooms) {
    const top = F - ROOM, w = x1 - x0;
    sc.custom([x0, top, x1, F], (c) => {
      rect(c, x0, top, w, ROOM, col, 0);
      if (pat === 'stripes') {
        c.beginPath(); for (let x = x0 + 20; x < x1; x += 44) c.rect(x, top, 16, ROOM);
        c.fillStyle = tint(col, 0.3); c.fill();
      } else if (pat === 'dots') {
        c.beginPath();
        for (let y = top + 24, row = 0; y < F - 20; y += 36, row++) for (let x = x0 + 20 + (row % 2) * 18; x < x1; x += 36) { c.moveTo(x + 3.5, y); c.arc(x, y, 3.5, 0, Math.PI * 2); }
        c.fillStyle = tint(col, 0.45); c.fill();
      } else if (pat === 'wainscot') {
        rect(c, x0, F - 110, w, 100, tint(col, -0.14), 0);
        c.beginPath(); for (let x = x0 + 14; x < x1 - 40; x += 70) c.rect(x, F - 96, 56, 76);
        c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
        rect(c, x0, F - 116, w, 7, COL.white, 1.2);
      }
      rect(c, x0, F - 10, w, 10, COL.white, 1.2);
    });
    sc.surface(x0 + 12, x1 - 12, F, 0.55);
  }
  // kitchen backsplash tiles
  sc.custom([1950, 900, 2250, 970], (c) => {
    rect(c, 1950, 900, 300, 70, COL.white, 1.2);
    c.beginPath();
    for (let x = 1950; x <= 2250; x += 20) { c.moveTo(x, 900); c.lineTo(x, 970); }
    for (let y = 900; y <= 970; y += 17.5) { c.moveTo(1950, y); c.lineTo(2250, y); }
    c.strokeStyle = '#9fd0e0'; c.lineWidth = 1; c.stroke();
  });

  // ------------------------------------------------------------ building shell
  sc.custom([330, 320, 2470, 1440], (c) => {
    const brick = '#d9785a';
    for (const x of [350, 2420]) {
      rect(c, x, 340, 30, F0 - 340, brick, 2.5);
      c.beginPath();
      for (let y = 356, i = 0; y < F0; y += 16, i++) { c.moveTo(x, y); c.lineTo(x + 30, y); const bx = x + (i % 2 ? 10 : 20); c.moveTo(bx, y - 16); c.lineTo(bx, y); }
      c.strokeStyle = tint(brick, -0.25); c.lineWidth = 0.9; c.stroke();
      rect(c, x, 340, 30, F0 - 340, null, 2.5);
      rect(c, x - 8, 330, 46, 12, COL.greyL, 2);
    }
    for (const y of [ROOF]) rect(c, 380, y, 2040, 30, '#b9bec6', 2.5);
    for (const y of [F2, F1]) rect(c, 380, y, 2040, 20, '#b9bec6', 2.5);
    for (const [x, F] of [[600, F2], [1450, F2], [600, F1], [1830, F1], [600, F0], [1350, F0]]) rect(c, x, F - ROOM, 20, ROOM, '#d8cfc2', 2);
    rect(c, 340, F0, 2120, 28, '#9aa0a8', 2.5);
  });

  // ------------------------------------------------------------ top floor: boss office + meeting room
  sc.put('stairs', 490, F2);
  sc.put('bookshelf', 680, F2);
  sc.put('window', 870, 600);
  sc.put('clock', 1060, 470, { pi: 0 });
  sc.put('painting', 1335, 560, { pi: 0 });
  sc.put('plant', 760, F2, { pi: 0 });
  sc.put('rug', 1080, F2 + 2, { pi: 0, noSurf: true });
  sc.put('officeChair', 1080, F2, { pi: 6 });
  sc.put('bigDesk', 1080, F2);
  sc.put('globe', 985, F2 - 80);
  sc.put('monitor', 1045, F2 - 80);
  sc.put('deskLamp', 1170, F2 - 80, { pi: 2, flip: true });
  sc.put('trashBin', 1212, F2, { pi: 1 });
  sc.put('sofa', 1335, F2, { pi: 3 });
  sc.put('ceilingLamp', 870, F2 - ROOM + 60, { pi: 1 });
  sc.put('ceilingLamp', 1335, F2 - ROOM + 60, { pi: 1 });

  sc.put('whiteboard', 1650, 640);
  sc.put('window', 1985, 600);
  sc.put('clock', 2200, 482, { pi: 1 });
  sc.put('poster', 2340, 610, { pi: 1 });
  sc.put('waterCooler', 1510, F2);
  [1785, 1882, 1980, 2078, 2175].forEach((x, i) => sc.put('officeChair', x, F2, { pi: i }));
  sc.put('meetingTable', 1980, F2);
  sc.put('laptop', 1830, F2 - 76);
  sc.put('laptop', 2130, F2 - 76);
  sc.put('plant', 2385, F2, { pi: 2 });
  sc.put('ceilingLamp', 1750, F2 - ROOM + 60, { pi: 2 });
  sc.put('ceilingLamp', 2200, F2 - ROOM + 60, { pi: 2 });

  // ------------------------------------------------------------ middle floor: open-plan + kitchen
  sc.put('stairs', 490, F1);
  for (const x of [770, 1225, 1680]) sc.put('window', x, 950, { seed: x });
  sc.put('poster', 995, 930, { pi: 0 });
  sc.put('clock', 1450, 830, { pi: 2 });
  [770, 1225, 1680].forEach((x, i) => {
    sc.put('officeChair', x, F1, { pi: i + 1 });
    sc.put('desk', x, F1, { pi: i });
    sc.put('monitor', x - 20, F1 - 76);
  });
  sc.put('smallPlant', 835, F1 - 76, { pi: 0 });
  sc.put('deskLamp', 1292, F1 - 76, { pi: 1, flip: true });
  sc.put('bookStack', 1745, F1 - 76);
  sc.put('filingCabinet', 960, F1, { pi: 0 });
  sc.put('smallPlant', 960, F1 - 132, { pi: 1, s: 1.4 });
  sc.put('filingCabinet', 1440, F1, { pi: 1 });
  sc.put('printer', 1440, F1 - 132);
  sc.put('plant', 1040, F1, { pi: 4 });
  sc.put('trashBin', 875, F1, { pi: 0 });
  sc.put('trashBin', 1335, F1, { pi: 2 });
  [770, 1225, 1680].forEach((x) => sc.put('ceilingLamp', x, F1 - ROOM + 60, { pi: 0 }));

  sc.put('upperCabinet', 2100, 860, { pi: 0 });
  sc.put('fridge', 1900, F1);
  sc.put('kitchenCounter', 2100, F1, { pi: 0 });
  sc.put('microwave', 2010, F1 - 92);
  sc.put('fruitBowl', 2080, F1 - 92);
  sc.put('coffeeMachine', 2218, F1 - 92);
  sc.put('vendingMachine', 2340, F1);
  sc.put('clock', 2340, 852, { pi: 3 });
  sc.put('ceilingLamp', 1900, F1 - ROOM + 60, { pi: 3 });

  // ------------------------------------------------------------ ground floor: storage + reception
  sc.put('stairs', 490, F0);
  sc.put('metalShelf', 720, F0);
  sc.put('box', 690, F0 - 70, { pi: 0 });
  sc.put('box', 752, F0 - 130, { pi: 1 });
  sc.put('box', 700, F0 - 196, { pi: 2 });
  sc.put('box', 758, F0 - 10, { pi: 1 });
  sc.put('window', 1250, 1290, { seed: 4 });
  sc.put('copier', 900, F0);
  sc.put('filingCabinet', 1005, F0, { pi: 2 });
  sc.put('filingCabinet', 1057, F0, { pi: 3 });
  sc.put('poster', 1030, 1240, { pi: 2 });
  sc.put('box', 1150, F0, { pi: 0 });
  sc.put('box', 1158, F0 - 42, { pi: 2 });
  sc.put('box', 1212, F0, { pi: 1 });
  sc.put('trashBin', 1305, F0, { pi: 1 });
  sc.put('ceilingLamp', 800, F0 - ROOM + 60, { pi: 0 });
  sc.put('ceilingLamp', 1150, F0 - ROOM + 60, { pi: 0 });

  sc.put('logoSign', 1700, 1200);
  sc.put('door', 2290, F0);
  sc.put('painting', 2040, 1270, { pi: 1, seed: 21 });
  sc.put('plant', 1420, F0, { pi: 1 });
  sc.put('coatRack', 1492, F0);
  sc.put('receptionDesk', 1700, F0);
  sc.put('monitor', 1765, F0 - 110);
  sc.put('smallPlant', 1615, F0 - 110, { pi: 2, s: 1.3 });
  sc.put('plant', 1890, F0, { pi: 3 });
  sc.put('rug', 2040, F0 + 2, { pi: 2, noSurf: true });
  sc.put('sofa', 2040, F0, { pi: 1 });
  sc.put('coffeeTable', 2040, F0);
  sc.put('plant', 2180, F0, { pi: 0 });
  sc.put('plant', 2388, F0, { pi: 2 });
  sc.put('ceilingLamp', 1700, F0 - ROOM + 60, { pi: 3 });
  sc.put('ceilingLamp', 2040, F0 - ROOM + 60, { pi: 3 });

  // ------------------------------------------------------------ rooftop
  sc.surface(390, 2410, ROOF, 0.5);
  sc.put('roofShed', 490, ROOF);
  sc.put('acUnit', 700, ROOF);
  sc.put('acUnit', 850, ROOF);
  sc.put('waterTank', 1150, ROOF);
  sc.put('roofSign', 1650, ROOF);
  sc.put('antenna', 2050, ROOF);
  sc.put('dish', 2200, ROOF);
  sc.put('acUnit', 2340, ROOF);

  // ------------------------------------------------------------ street (in front of the building)
  sc.custom([0, F0, W, H], (c) => {
    rect(c, 0, F0 + 4, W, 34, '#7cc66e', 0);
    line(c, [0, F0 + 4, 340, F0 + 4], 2); line(c, [2460, F0 + 4, W, F0 + 4], 2);
    rect(c, 0, 1438, W, 18, '#d9d6cf', 2);
    rect(c, 0, 1456, W, H - 1456, '#6e7480', 2);
    c.beginPath(); for (let x = 30; x < W; x += 140) c.rect(x, 1506, 70, 7);
    fs(c, COL.white, 1.2);
  });
  sc.surface(10, 340, 1424, 0.4);
  sc.surface(2460, 2790, 1424, 0.4);
  sc.surface(10, 2790, 1452, 0.25);
  sc.surface(10, 2790, 1546, 0.2);
  sc.put('streetLamp', 60, 1438);
  sc.put('bush', 300, 1440, { pi: 0 });
  sc.put('hydrant', 2478, 1440);
  sc.put('bench', 2560, 1440, { pi: 1 });
  sc.put('mailbox', 2765, 1440);
  sc.put('bush', 2520, 1440, { pi: 1, s: 0.6, seed: 7 });
  sc.put('car', 880, 1546, { pi: 0 });
  sc.put('car', 1960, 1546, { pi: 2, flip: true });

  // ------------------------------------------------------------ hidden objects
  sc.scatter(seed, officeLevel.targets, officeLevel.perType, DECOYS, 170);
  return sc;
}
