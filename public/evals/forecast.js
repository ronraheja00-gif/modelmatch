// Tests of models that forecast numbers. Each series follows a pattern we made with a little noise, so the numbers that come next are known.
// A forecast is correct when it is off by no more than 10% of a usual value, on average over the numbers asked for.
const set = (rows) => rows.map(([id, skill, what, unit, past, next]) => ({ id, skill, past, next, ask: `${what} The last ${past.length}, one per ${unit}: ${past.join(', ')}. What are the next ${next.length}?`, right: next.join(', ') }));

export const FORECAST = { forecast: set([
  ['f-growth', 'Follow steady growth', 'Monthly orders of a shop that grows by the same amount each month.', 'month', [209, 211, 226, 230, 252, 264, 277, 289, 297, 304, 325, 328, 342, 353, 374, 380, 387, 408, 416, 431, 438, 456, 466, 480, 494, 504, 506, 523, 539, 544], [567, 571, 590, 603, 604, 626, 628, 643]],
  ['f-week', 'Follow a weekly rhythm', 'Daily cups of tea sold, with busy weekends.', 'day', [98, 101, 109, 125, 160, 201, 145, 93, 100, 110, 116, 162, 189, 140, 96, 103, 101, 123, 150, 189, 146, 96, 106, 113, 127, 156, 196, 148, 95, 104, 110, 118, 156, 190, 146, 86, 100, 101, 120, 159, 185, 147], [100, 103, 109, 119, 153, 192, 141]],
  ['f-year', 'Follow the seasons', 'Monthly sales of a sweet shop, with a peak in October and November.', 'month', [380, 391, 446, 475, 501, 517, 498, 463, 510, 685, 759, 552, 385, 387, 459, 452, 503, 524, 477, 494, 535, 661, 755, 572, 370, 393, 440, 489, 493, 520, 479, 476, 536, 660, 745, 546, 385, 388, 455, 462, 505, 540, 475, 488, 517, 671, 747, 543], [393, 372, 487, 480, 510, 509]],
  ['f-flat', 'Stay level when nothing changes', 'Daily calls to a helpline.', 'day', [75, 80, 79, 83, 77, 78, 83, 76, 78, 89, 74, 84, 76, 81, 81, 77, 83, 80, 80, 84, 83, 90, 85, 77, 86, 84, 82, 84, 86, 82, 80, 78, 82, 82, 80, 78, 81, 80, 77, 83], [81, 79, 83, 83, 79]],
  ['f-fall', 'Follow a steady fall', 'Monthly newspaper copies sold.', 'month', [896, 877, 874, 842, 850, 828, 802, 789, 785, 774, 761, 727, 722, 706, 688, 673, 660, 647, 632, 609, 591, 583, 567, 551, 539, 525, 518, 493, 481, 477, 463, 437], [419, 401, 399, 374, 354, 353, 331, 317]],
  ['f-weekgrow', 'Follow growth and a weekly rhythm together', 'Daily visitors to a new website.', 'day', [67, 71, 73, 94, 133, 168, 120, 90, 97, 117, 127, 181, 223, 180, 121, 138, 148, 156, 222, 296, 219, 147, 160, 171, 207, 270, 340, 258, 187, 205, 209, 246, 318, 386, 311, 201, 228, 236, 259, 367, 446, 347, 238, 256, 263, 305, 404, 506, 380], [247, 270, 298, 329, 452, 561, 428]],
  ['f-spike', 'Not repeat a one-time jump', 'Daily parcels sent. One big order came in the past.', 'day', [61, 58, 62, 63, 61, 57, 60, 58, 61, 62, 62, 59, 60, 61, 61, 56, 59, 59, 58, 59, 60, 67, 60, 59, 63, 59, 55, 59, 60, 64, 60, 61, 63, 243, 57, 65, 55, 58, 57, 56], [65, 60, 63, 63, 59]],
  ['f-step', 'Take a new level as the new normal', 'Daily meals served. A second kitchen opened half way.', 'day', [152, 150, 139, 142, 147, 142, 155, 153, 141, 161, 153, 152, 152, 151, 149, 149, 156, 164, 143, 144, 152, 144, 144, 150, 142, 144, 261, 257, 257, 258, 260, 262, 253, 255, 269, 255, 260, 260, 267, 257, 258, 254, 262, 266], [268, 263, 261, 257, 258]],
  ['f-closed', 'Know the closed day', 'Daily bills of a shop that is closed every seventh day.', 'day', [99, 91, 88, 82, 91, 94, 0, 95, 87, 88, 94, 88, 87, 0, 87, 89, 97, 89, 96, 82, 0, 89, 88, 90, 89, 88, 94, 0, 89, 92, 89, 97, 90, 94, 0, 91, 94, 90, 91, 93, 91, 0], [92, 82, 97, 86, 89, 87, 0]],
  ['f-yeargrow', 'Follow growth and the seasons together', 'Monthly electricity use of a growing factory.', 'month', [407, 474, 501, 534, 555, 502, 441, 368, 322, 311, 333, 394, 460, 548, 593, 636, 638, 582, 518, 445, 378, 364, 388, 465, 540, 625, 687, 730, 705, 666, 586, 511, 427, 424, 432, 521, 608, 721, 813, 811, 813, 729, 660, 550, 498, 487, 501, 586, 667, 802, 881, 912, 910, 841, 724, 610, 529, 523, 553, 641], [763, 887, 966, 1002, 994, 918]],
  ['f-alternate', 'Follow a pattern of two steps', 'Weekly deliveries that are large one week and small the next.', 'week', [62, 139, 62, 143, 56, 143, 59, 139, 51, 142, 63, 138, 59, 142, 62, 135, 61, 139, 61, 142, 59, 138, 61, 136, 63, 140, 58, 136, 59, 140, 57, 140, 62, 143, 58, 143], [59, 142, 61, 136]],
  ['f-slow', 'Notice that growth is slowing down', 'Weekly members of a gym that is nearly full.', 'week', [17, 52, 83, 108, 130, 146, 168, 179, 201, 211, 220, 228, 239, 245, 256, 266, 270, 276, 278, 280, 293, 289, 295, 292, 298, 305, 304, 309, 303, 312, 313, 312, 310, 312, 311, 317], [313, 317, 314, 321]],
]) };

/** How far a forecast is from what came next, as a share of a usual value. Infinity when numbers are missing. */
export function missedBy({ past, next }, guess) {
  if (guess.length !== next.length || !guess.every(Number.isFinite)) return Infinity;
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  return mean(next.map((n, i) => Math.abs(n - guess[i]))) / mean(past.slice(-14));
}
export const closeEnough = (question, guess) => missedBy(question, guess) <= 0.1;
