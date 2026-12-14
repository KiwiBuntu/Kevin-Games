// Tidy Up: what can be lying on the floor, and how each level's mess is made.
const Mess = (() => {
  // each room: its colours, its hiding boxes and the things that live in it ([emoji, one, many])
  const ROOMS = [
    {
      key: 'toys', what: 'toys', boxes: ['📦', '🧺'],
      wall: '#ffe3a3', stripe: '#ffd57a', floor: '#d9a066', board: '#c4884f', rug: '#8fd0ff', rug2: '#5fb8f5',
      items: [
        ['🧸', 'teddy', 'teddies'], ['🚗', 'red car', 'red cars'], ['⚽', 'football', 'footballs'],
        ['🦖', 'dinosaur', 'dinosaurs'], ['🚀', 'rocket', 'rockets'], ['🤖', 'robot', 'robots'],
        ['🎲', 'dice', 'dice'], ['🧩', 'puzzle piece', 'puzzle pieces'], ['🪀', 'yo-yo', 'yo-yos'],
        ['🦆', 'duck', 'ducks'], ['🚂', 'train', 'trains'], ['🧱', 'brick', 'bricks'], ['🪁', 'kite', 'kites'],
        ['🚕', 'taxi', 'taxis'], ['🚙', 'blue car', 'blue cars'], ['🏀', 'basketball', 'basketballs'],
        ['🎾', 'tennis ball', 'tennis balls'], ['🦕', 'long-neck dinosaur', 'long-neck dinosaurs'],
        ['🚓', 'police car', 'police cars'], ['🚒', 'fire engine', 'fire engines'], ['🐊', 'crocodile', 'crocodiles'],
        ['🦄', 'unicorn', 'unicorns'], ['🐸', 'frog', 'frogs'], ['🥁', 'drum', 'drums'], ['🎺', 'trumpet', 'trumpets'],
        ['🚁', 'helicopter', 'helicopters'], ['✈️', 'aeroplane', 'aeroplanes'], ['⛵', 'sailing boat', 'sailing boats'], ['🚜', 'tractor', 'tractors'],
        ['🏐', 'volleyball', 'volleyballs'], ['🪃', 'boomerang', 'boomerangs'], ['🐙', 'octopus', 'octopuses'],
      ],
    },
    {
      key: 'clothes', what: 'clothes', boxes: ['🧺', '🧺'],
      wall: '#d8ecff', stripe: '#c2e0ff', floor: '#e8c9a0', board: '#d5b083', rug: '#ffb3d1', rug2: '#ff8fbd',
      items: [
        ['🧦', 'sock', 'socks'], ['👕', 'T-shirt', 'T-shirts'], ['👖', 'pair of jeans', 'jeans'], ['🧢', 'cap', 'caps'],
        ['👟', 'sneaker', 'sneakers'], ['🧤', 'glove', 'gloves'], ['🩳', 'pair of shorts', 'shorts'], ['🥾', 'boot', 'boots'],
        ['🎩', 'top hat', 'top hats'], ['👒', 'sun hat', 'sun hats'], ['🧣', 'scarf', 'scarves'], ['👗', 'dress', 'dresses'],
        ['🩴', 'jandal', 'jandals'], ['🕶️', 'pair of sunglasses', 'sunglasses'], ['🎒', 'school bag', 'school bags'],
        ['👔', 'shirt and tie', 'shirts and ties'], ['🧥', 'coat', 'coats'],
        ['🥿', 'slipper', 'slippers'], ['👘', 'dressing gown', 'dressing gowns'], ['🩲', 'pair of undies', 'undies'], ['👛', 'purse', 'purses'],
        ['⛑️', 'helmet', 'helmets'], ['👓', 'pair of glasses', 'glasses'], ['🪖', 'army helmet', 'army helmets'],
      ],
    },
    {
      key: 'kitchen', what: 'food', boxes: ['🛍️', '📦'],
      wall: '#e0f5d8', stripe: '#cdeec0', floor: '#f2f2f2', board: '#d6d6dc', rug: '#ffd28f', rug2: '#ffbb5c',
      items: [
        ['🍎', 'apple', 'apples'], ['🍌', 'banana', 'bananas'], ['🥕', 'carrot', 'carrots'], ['🍞', 'loaf of bread', 'loaves of bread'],
        ['🧀', 'piece of cheese', 'pieces of cheese'], ['🥚', 'egg', 'eggs'], ['🍪', 'cookie', 'cookies'], ['🥄', 'spoon', 'spoons'],
        ['🍩', 'doughnut', 'doughnuts'], ['🍅', 'tomato', 'tomatoes'], ['🍒', 'cherry', 'cherries'], ['🥦', 'broccoli', 'broccolis'],
        ['🍇', 'bunch of grapes', 'bunches of grapes'], ['🍐', 'pear', 'pears'], ['🍊', 'orange', 'oranges'], ['🍋', 'lemon', 'lemons'],
        ['🍓', 'strawberry', 'strawberries'], ['🍏', 'green apple', 'green apples'], ['☕', 'cup', 'cups'], ['🥛', 'glass of milk', 'glasses of milk'],
        ['🍉', 'watermelon', 'watermelons'], ['🍍', 'pineapple', 'pineapples'], ['🥝', 'kiwifruit', 'kiwifruit'], ['🥑', 'avocado', 'avocados'],
        ['🌽', 'corn cob', 'corn cobs'], ['🥐', 'croissant', 'croissants'], ['🧁', 'cupcake', 'cupcakes'], ['🍦', 'ice cream', 'ice creams'], ['🥔', 'potato', 'potatoes'],
      ],
    },
    {
      key: 'art', what: 'art things', boxes: ['📦', '🗃️'],
      wall: '#f3e0ff', stripe: '#e8ccff', floor: '#b9d3e8', board: '#a3c2dc', rug: '#fff08f', rug2: '#ffe45c',
      items: [
        ['✏️', 'pencil', 'pencils'], ['🖍️', 'crayon', 'crayons'], ['🖌️', 'paintbrush', 'paintbrushes'], ['📕', 'red book', 'red books'],
        ['📗', 'green book', 'green books'], ['📘', 'blue book', 'blue books'], ['📙', 'orange book', 'orange books'],
        ['✂️', 'pair of scissors', 'scissors'], ['📏', 'ruler', 'rulers'], ['📎', 'paper clip', 'paper clips'], ['🎨', 'paint palette', 'paint palettes'],
        ['🖊️', 'pen', 'pens'], ['📐', 'triangle ruler', 'triangle rulers'], ['📓', 'notebook', 'notebooks'], ['🧽', 'sponge', 'sponges'],
        ['🎵', 'music note', 'music notes'], ['⭐', 'star', 'stars'],
        ['🖼️', 'picture', 'pictures'], ['📒', 'yellow book', 'yellow books'], ['🗒️', 'notepad', 'notepads'], ['✉️', 'envelope', 'envelopes'],
        ['🧶', 'ball of wool', 'balls of wool'], ['🎀', 'ribbon', 'ribbons'], ['🔍', 'magnifying glass', 'magnifying glasses'], ['🗺️', 'map', 'maps'],
      ],
    },
    {
      key: 'shed', what: 'tools', boxes: ['🧰', '📦'],
      wall: '#e9dccb', stripe: '#dccbb4', floor: '#9fa6ad', board: '#8a9198', rug: '#b5e08f', rug2: '#95d065',
      items: [
        ['🔨', 'hammer', 'hammers'], ['🔧', 'spanner', 'spanners'], ['🪛', 'screwdriver', 'screwdrivers'], ['🪚', 'saw', 'saws'],
        ['🧲', 'magnet', 'magnets'], ['🔦', 'torch', 'torches'], ['🪣', 'bucket', 'buckets'], ['🔩', 'nut and bolt', 'nuts and bolts'],
        ['⚙️', 'cog', 'cogs'], ['🪜', 'ladder', 'ladders'], ['🚲', 'bike', 'bikes'], ['🛴', 'scooter', 'scooters'],
        ['🏏', 'cricket bat', 'cricket bats'], ['🧯', 'fire extinguisher', 'fire extinguishers'], ['🪴', 'pot plant', 'pot plants'],
        ['🔑', 'key', 'keys'], ['🧹', 'broom', 'brooms'],
        ['⛏️', 'pick', 'picks'], ['🔋', 'battery', 'batteries'], ['💡', 'light bulb', 'light bulbs'], ['🪝', 'hook', 'hooks'],
        ['🧴', 'bottle', 'bottles'], ['🏓', 'ping pong bat', 'ping pong bats'], ['🛞', 'wheel', 'wheels'], ['🥅', 'goal net', 'goal nets'],
      ],
    },
  ];

  // things that are easy to mix up: from level 4 these turn up together
  const LOOKALIKES = [
    ['🚗', '🚕', '🚙', '🚓'], ['⚽', '🏀', '🎾', '🏐'], ['🦖', '🦕', '🐊'], ['🚂', '🚒', '🚜'], ['🚁', '✈️'],
    ['👟', '🥾', '🩴'], ['🧢', '🎩', '👒', '⛑️', '🪖'], ['🕶️', '👓'], ['👕', '👔', '🧥'], ['👖', '🩳'],
    ['🍎', '🍅', '🍒', '🍓'], ['🍏', '🍐', '🥝', '🥑'], ['🍊', '🍋'], ['☕', '🥛'],
    ['📕', '📗', '📘', '📙', '📒', '📓'], ['✏️', '🖍️', '🖊️', '🖌️'], ['📏', '📐'],
    ['🔨', '🪛', '🔧', '⛏️'], ['⚙️', '🔩'], ['🚲', '🛴'],
  ];

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // roughly -1..1, bunched in the middle

  // How big level n is. Grows steadily, tops out around level 16.
  function shape(n) {
    return {
      kinds: Math.min(12, 4 + Math.floor((n - 1) / 2)),
      lo: Math.min(8, 4 + Math.floor(n / 3)),
      hi: Math.min(10, 5 + Math.floor(n / 2)),
      boxes: n < 3 ? 0 : Math.min(3, 1 + Math.floor((n - 3) / 3)),
      lookalikes: n >= 4,
      kitten: n >= 2,
      cover: Math.min(2.6, 1.1 + n * 0.1), // how many times over the floor is covered
    };
  }

  function make(n) {
    const S = shape(n);
    const room = ROOMS[(n - 1) % ROOMS.length];
    // after level 10 the next room's things get mixed in too
    let pool = room.items.slice();
    if (n > 10) pool = pool.concat(ROOMS[n % ROOMS.length].items);

    // choose the kinds, pulling lookalikes in together
    const byEmoji = Object.fromEntries(pool.map(it => [it[0], it]));
    const chosen = [];
    const add = it => { if (it && !chosen.includes(it) && chosen.length < S.kinds) chosen.push(it); };
    if (S.lookalikes) {
      const groups = shuffle(LOOKALIKES.map(g => g.filter(e => byEmoji[e])).filter(g => g.length >= 2));
      const howMany = Math.min(groups.length, 1 + Math.floor(n / 5));
      groups.slice(0, howMany).forEach(g => shuffle(g.slice()).slice(0, Math.min(g.length, 2 + Math.floor(n / 8))).forEach(e => add(byEmoji[e])));
    }
    shuffle(pool.slice()).forEach(add);

    const jobs = chosen.map(([e, one, many]) => ({ e, one, many, need: randInt(S.lo, S.hi), got: 0, coming: 0 }));

    // the things themselves; x, y are 0..1 across the floor
    const things = [];
    jobs.forEach((j, k) => { for (let i = 0; i < j.need; i++) things.push({ kind: k, e: j.e, sc: rand(0.85, 1.15) }); });
    shuffle(things);

    // messy piles plus a scattering everywhere
    const piles = [];
    const nPiles = Math.min(5, 2 + Math.floor(things.length / 15));
    for (let i = 0; i < nPiles; i++) piles.push({ x: rand(0.15, 0.85), y: rand(0.2, 0.8) });
    const place = t => {
      if (Math.random() < 0.7) {
        const p = piles[Math.floor(Math.random() * piles.length)];
        t.x = p.x + gauss() * 0.22;
        t.y = p.y + gauss() * 0.28;
      } else {
        t.x = Math.random();
        t.y = Math.random();
      }
      t.x = Math.max(0.03, Math.min(0.97, t.x));
      t.y = Math.max(0.05, Math.min(0.95, t.y));
      t.rot = rand(-0.7, 0.7);
    };
    things.forEach(place);

    // boxes and baskets, each hiding a share of the things
    const boxes = [];
    for (let b = 0; b < S.boxes; b++) {
      const box = { kind: -1, box: true, e: room.boxes[b % room.boxes.length], sc: 1.8, rot: rand(-0.15, 0.15), inside: [] };
      place(box);
      box.x = Math.max(0.1, Math.min(0.9, box.x));
      box.y = Math.max(0.15, Math.min(0.85, box.y));
      boxes.push(box);
    }
    if (boxes.length) {
      const share = Math.floor(things.length * 0.25);
      for (let i = 0; i < share; i++) boxes[i % boxes.length].inside.push(things[i]);
      boxes.forEach(b => b.inside.forEach(t => { t.hidden = true; }));
    }

    let all = things.concat(boxes);
    if (S.kitten) {
      // the kitten hides right in the middle of a pile
      const p = piles[Math.floor(Math.random() * piles.length)];
      const kitty = { kind: -1, kitten: true, e: '🐈', sc: 1.1, x: p.x, y: p.y, rot: rand(-0.3, 0.3) };
      all.push(kitty);
    }
    // a random stacking order, with the boxes and the kitten never right on top
    all = shuffle(all);
    const extras = all.filter(t => t.box || t.kitten);
    all = all.filter(t => !t.box && !t.kitten);
    extras.forEach(t => all.splice(Math.floor(Math.random() * all.length * 0.6), 0, t));

    return { room, jobs, things: all, cover: S.cover };
  }

  return { make, shape, ROOMS };
})();
