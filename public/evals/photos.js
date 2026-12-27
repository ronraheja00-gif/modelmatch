// Tests of models that sort photos into groups named in words. Every photo is free of copyright: its maker or owner gave it to everyone.
// The copies come with scikit-image, whose source names each maker: https://github.com/scikit-image/scikit-image
const set = (rows) => rows.map(([id, skill, alt, size, labels, right]) => ({ id, skill, alt, size, labels, right, ask: `Which of these is it: ${labels.join(', ')}?` }));

export const PHOTOS = {
  photos: set([
    ['h-cat', 'Name an animal', 'A close-up of a tabby cat with green eyes', [451, 300], ['a cat', 'a dog', 'a fox', 'a rabbit', 'a tiger'], 'a cat'],
    ['h-eagle', 'Name a bird', 'A dark eagle on a perch, on grass', [579, 640], ['an owl', 'an eagle', 'a parrot', 'a chicken', 'a pigeon'], 'an eagle'],
    ['h-horse', 'Know a shape', 'The black outline of a horse', [400, 328], ['a donkey', 'a cow', 'a horse', 'a camel', 'a deer'], 'a horse'],
    ['h-coffee', 'Name a drink', 'A cup of coffee with a spoon, seen from above', [600, 400], ['a cup of green tea', 'a bowl of soup', 'a glass of milk', 'a cup of coffee', 'a glass of juice'], 'a cup of coffee'],
    ['h-coins', 'Name small things', 'Rows of old coins', [384, 303], ['buttons', 'bottle caps', 'cookies', 'wheels', 'coins'], 'coins'],
    ['h-rocket', 'Know a place at night', 'A rocket on its launch pad at dusk', [640, 427], ['a rocket on a launch pad', 'a lighthouse', 'a factory', 'an oil well', 'a football stadium'], 'a rocket on a launch pad'],
    ['h-bricks', 'Know a building material', 'Rows of bricks', [512, 512], ['roof tiles', 'bricks', 'wood', 'marble', 'cloth'], 'bricks'],
    ['h-gravel', 'Tell stones from sand', 'Small stones, close together', [512, 512], ['sand', 'soil', 'gravel', 'asphalt', 'snow'], 'gravel'],
    ['h-grass', 'Name plants', 'Grass from above', [512, 512], ['fallen leaves', 'moss', 'a field of rice', 'grass', 'carpet'], 'grass'],
    ['h-stars', 'Know what is far away', 'Many galaxies on black', [640, 558], ['fireworks', 'city lights at night', 'snow falling', 'paint splashes', 'galaxies in space'], 'galaxies in space'],
    ['h-notes', 'Tell writing from print', 'Handwritten formulas on paper', [448, 172], ['handwritten mathematics', 'a printed page', 'a map', 'a drawing of a house', 'a sheet of music'], 'handwritten mathematics'],
    ['h-filming', 'Say what someone does', 'A person looks through a camera on a stand', [512, 512], ['a person playing golf', 'a person using a camera', 'a person reading a book', 'a person riding a bicycle', 'a person fishing'], 'a person using a camera'],
  ]),
};
