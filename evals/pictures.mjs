// Draws the pictures for the picture tests. Usage: node evals/pictures.mjs (needs Playwright and a font with Hindi letters)
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const out = new URL('../public/evals/pictures/', import.meta.url).pathname;
const row = (cells, tag = 'td') => `<tr>${cells.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
const bill = `<style>.b{width:440px;margin:30px auto;padding:30px;background:#fff;border:1px solid #bbb;font:22px monospace}.b p{display:flex;justify-content:space-between;margin:12px 0}.b h1{font-size:28px;text-align:center}hr{border:0;border-top:2px dashed #555}</style>
<div class=b><h1>Corner Kitchen Store</h1><hr><p><span>Tea towel x2</span><span>180.00</span></p><p><span>Pressure cooker</span><span>899.00</span></p><p><span>Glass x3</span><span>255.00</span></p><p><span>Ladle</span><span>70.00</span></p><hr><p><span>Items total</span><span>1,404.00</span></p><p><span>Discount</span><span>-120.00</span></p><p style="font-weight:bold;font-size:26px"><span>TO PAY</span><span>₹1,284.00</span></p></div>`;
const bars = [['Jan', 420], ['Feb', 290], ['Mar', 340], ['Apr', 180], ['May', 510]];
const chart = `<svg width=800 height=600 font-family=sans-serif font-size=22><text x=400 y=40 text-anchor=middle font-size=28>Orders per month</text>
${bars.map(([m, v], i) => `<rect x=${110 + i * 130} y=${530 - v * 0.85} width=80 height=${v * 0.85} fill=#3a6ea5 /><text x=${150 + i * 130} y=565 text-anchor=middle>${m}</text><text x=${150 + i * 130} y=${520 - v * 0.85} text-anchor=middle>${v}</text>`).join('')}<path d="M80 530H760" stroke=#000 /></svg>`;
const table = `<style>table{margin:90px auto;border-collapse:collapse;font:26px sans-serif}td,th{border:2px solid #333;padding:22px 30px}</style><table>${row(['', '9:00', '10:00', '11:00'], 'th')}${row(['<b>Monday</b>', 'Maths', 'History', 'English'])}${row(['<b>Tuesday</b>', 'Physics', 'Maths', 'Chemistry'])}${row(['<b>Wednesday</b>', 'English', 'Physics', 'Geography'])}</table>`;
const squares = [[90, 80], [640, 110], [330, 210], [560, 330], [130, 400], [420, 470], [680, 480]];
const discs = [[240, 90], [470, 100], [170, 250], [690, 260], [300, 380], [560, 520]];
const scatter = `<svg width=800 height=600>${squares.map(([x, y], i) => `<rect x=${x - 30} y=${y - 30} width=60 height=60 fill=${i % 2 ? '#d1495b' : '#2e4057'} />`).join('')}${discs.map(([x, y], i) => `<circle cx=${x} cy=${y} r=32 fill=${i % 2 ? '#d1495b' : '#2e4057'} />`).join('')}</svg>`;
const shapes = '<svg width=800 height=600><path d="M160 220l80 150H80z" fill="#2e4057"/><path d="M400 205l24 66 70 3-55 43 19 68-58-39-58 39 19-68-55-43 70-3z" fill="#e0a100"/><circle cx=640 cy=300 r=75 fill="#d1495b"/></svg>';
const box = (text, on) => `<p style="font:30px sans-serif;margin:34px 90px"><svg width=44 height=44 style="vertical-align:middle;margin-right:20px"><rect x=2 y=2 width=40 height=40 fill=none stroke=#000 stroke-width=3 />${on ? '<path d="M9 22l10 11 17-24" fill=none stroke=#123a9e stroke-width=6 />' : ''}</svg>${text}</p>`;
const hand = (angle, length, width) => `<path d="M400 300L${400 + Math.sin(angle * Math.PI / 180) * length} ${300 - Math.cos(angle * Math.PI / 180) * length}" stroke=#111 stroke-width=${width} stroke-linecap=round />`;
const clock = `<svg width=800 height=600 font-family=sans-serif font-size=36><circle cx=400 cy=300 r=250 fill=#fff stroke=#111 stroke-width=8 />${Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x=${400 + Math.sin(a) * 210} y=${313 - Math.cos(a) * 210} text-anchor=middle>${i + 1}</text>`; }).join('')}${hand(4 * 30 + 17.5, 115, 14)}${hand(35 * 6, 180, 8)}<circle cx=400 cy=300 r=12 /></svg>`;
const board = (inner, colour) => `<div style="box-sizing:border-box;margin:60px auto;width:620px;padding:50px 30px;text-align:center;background:#fff;border:10px solid ${colour};border-radius:20px">${inner}</div>`;

const PAGES = {
  'p-bill': bill, 'p-dearest': bill, 'p-lowest': chart, 'p-value': chart, 'p-table': table, 'p-count': scatter, 'p-left': shapes, 'p-clock': clock,
  'p-sign': board('<p style="font:bold 64px sans-serif;margin:0 0 30px;color:#b00020">NO PARKING</p><p style="font:40px sans-serif;margin:0">9 am to 6 pm</p><p style="font:40px sans-serif;margin:16px 0 0">Monday to Saturday</p>', '#b00020'),
  'p-form': `<h1 style="font:bold 36px sans-serif;margin:70px 90px 40px">Delivery (tick one)</h1>${box('Standard, 3 to 5 days')}${box('Next day', true)}${box('Collect from shop')}`,
  'p-hindi': board('<p style="font:bold 60px sans-serif;margin:0 0 30px;color:#0b5d3b">दवाखाना</p><p style="font:40px sans-serif;margin:0">खुलने का समय</p><p style="font:44px sans-serif;margin:16px 0 0">सुबह 8 बजे से दोपहर 2 बजे तक</p>', '#0b5d3b'),
  'p-faded': '<div style="margin:120px 90px;transform:rotate(-7deg);filter:blur(1.1px);font:italic 34px serif;color:#b3aea2;line-height:1.7">Please note: the staff meeting<br>has moved from Thursday 2:30<br>to Friday 3:15, same room.</div>',
};
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
for (const [id, html] of Object.entries(PAGES)) {
  await page.setContent(`<!DOCTYPE html><body style="margin:0;background:${id === 'p-faded' ? '#d8d3c4' : '#f1f1f1'}">${html}`);
  await page.screenshot({ path: `${out}${id}.jpg`, type: 'jpeg', quality: 88 });
}
await browser.close();
