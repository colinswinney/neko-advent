/* Neko's Advent — all the words and day content in one place.
   Used by the page AND by tools/make-voice.js (which turns every spoken line into an audio file).
   After editing any text here, re-run:  node tools/make-voice.js */
(function (g) {
  const DAYS = [
    { icon: '⭐', title: 'Hooray, Neko!', say: 'Hi Neko! The Christmas countdown starts today! Pop eight stars to begin!', type: 'pop', cfg: { emoji: ['⭐', '🌟', '✨'], count: 8, bg: 'linear-gradient(#2b1b5e,#5b3fa8)' }, sticker: '🌟' },
    { icon: '🧜‍♀️', title: 'Mermaid Bubbles', say: 'The mermaids are blowing bubbles! Pop ten bubbles!', type: 'pop', cfg: { emoji: ['🫧', '🫧', '🐚', '🐠'], count: 10, bg: 'linear-gradient(#7fdcff,#2a7fd4)' }, sticker: '🧜‍♀️' },
    { icon: '🦄', title: 'Unicorn Match', say: 'Find the matching pairs! Tap two cards to flip them over.', type: 'match', cfg: { pairs: ['🦄', '🌈', '⭐'], back: '✨' }, sticker: '🦄' },
    { icon: '🥋', title: 'Taekwondo Time!', say: 'Put on your dobok! Kick the board five times to break it. Count in Korean with me!', type: 'kick', cfg: { taps: 5 }, sticker: '🥋' },
    { icon: '👞', title: 'Pakjesavond!', say: "It's Sinterklaas evening! Tap your shoe three times to see what Sinterklaas left!", type: 'shoe', cfg: { item: '👞', treats: ['🍫', '🍬', '🎁', '🍊', '🍪', '💌'], reveal: 'Sinterklaas came! Ozosnel ate your carrot, and Sinterklaas left you treats!' }, sticker: '🐴' },
    { icon: '🍪', title: 'Happy Sinterklaas Day!', say: 'Pepernoten are falling from the sky! Catch twelve!', type: 'pop', cfg: { emoji: ['🍪', '🍪', '🍫'], count: 12, bg: 'linear-gradient(#ffe7c2,#ffb86b)' }, sticker: '🍫' },
    { icon: '💃', title: 'Dance Freeze!', say: 'Dance like a superstar! But when the music stops, FREEZE!', type: 'dance', cfg: { dancer: '💃', moves: ['Wiggle your hips!', 'Spin around!', 'Jump jump jump!', 'Wave your arms up high!', 'Twirl like a ballerina!'] }, sticker: '💃' },
    { icon: '🐶', title: 'Pup Team Go!', say: 'If you were a rescue pup, what would your job be?', type: 'choose', cfg: { q: 'If you were a rescue pup, what would your job be?', options: [
      { e: '🚒', label: 'Fire pup', say: 'Fire pup to the rescue! Whoosh goes the water hose!' },
      { e: '🚓', label: 'Police pup', say: 'Police pup on the case! Keeping everyone safe!' },
      { e: '🚁', label: 'Sky pup', say: 'Sky pup is flying high! I can see the whole town!' },
      { e: '🌊', label: 'Water pup', say: 'Water pup! Splash! Saving the sea turtles!' }] }, sticker: '🐾' },
    { icon: '💖', title: 'Pink Pop Party', say: 'Pop the pink and black hearts, K-pop style!', type: 'pop', cfg: { emoji: ['💖', '💗', '🩷', '🖤'], count: 10, bg: 'linear-gradient(#1a1a1a,#ff4fa3)' }, sticker: '💖' },
    { icon: '🎈', title: 'Keepy Uppy!', say: "Don't let the balloon touch the floor! Tap it to keep it up!", type: 'keepy', cfg: { item: '🎈', goal: 8 }, sticker: '🎈' },
    { icon: '🐱', title: 'Kitty Hide-and-Seek', say: 'The kitties are hiding in the dollhouse! Tap the furniture to find all four kitties!', type: 'seek', cfg: {
      spots: [['🛋️', 'sofa'], ['🛁', 'bathtub'], ['🧺', 'basket'], ['🪴', 'plant'], ['📦', 'box'], ['🛏️', 'bed'], ['🧸', 'teddy bear'], ['🎁', 'present'], ['🪑', 'chair']],
      kitties: ['🐱', '😺', '🐈', '😸'],
      lines: { found: ['Meow! You found me!', 'Peekaboo! Meow!', 'Purr purr! Hello, Neko!', 'Hooray! You found all the kitties!'], empty: ['Not here! Keep looking!', 'No kitty here!'] } }, sticker: '🐱' },
    { icon: '🔍', title: 'Snowy Spot the Difference', say: 'Look very closely! Find five things that are different in the second picture!', type: 'spot', cfg: {
      items: [
        { e: '🏠', name: 'house', x: 13, y: 52, s: 20 }, { e: '🌲', name: 'tree', x: 34, y: 44, s: 17 }, { e: '⛄', name: 'snowman', x: 74, y: 68, s: 15 },
        { e: '☁️', name: 'cloud', x: 40, y: 15, s: 11 }, { e: '🛷', name: 'sled', x: 88, y: 88, s: 10 }, { e: '⭐', name: 'star', x: 12, y: 13, s: 8 },
        { e: '🦊', name: 'fox', alt: '🐰', altName: 'bunny', x: 25, y: 76, s: 13 },
        { e: '🎁', name: 'present', alt: '🧸', altName: 'teddy bear', x: 57, y: 84, s: 11 },
        { e: '🌲', name: 'tree', alt: '', x: 88, y: 46, s: 19 },
        { e: '', name: 'penguin', alt: '🐧', altName: 'penguin', x: 47, y: 62, s: 11 },
        { e: '☁️', name: 'cloud', alt: '🌈', altName: 'rainbow', x: 68, y: 16, s: 12 },
      ],
      lines: { found: ['You found one!', 'Good eyes!', 'Super spotting!', 'Just one more!'], hint: 'Look here!', done: 'You found them all! Amazing!' } }, sticker: '🧝' },
    { icon: '🥇', title: 'Gold Medal Race', say: 'Ready, set, go! Tap to jump over the hurdles and win the gold medal!', type: 'hurdle', cfg: {
      runner: '🏃‍♀️', goal: 8, lines: { oops: ['Oops! Keep running!'], win: 'You won the gold medal!' } }, sticker: '🥇' },
    { icon: '❄️', title: 'Snowball Fling', say: "Snowball fight! Pull the snowball back and let go to hit the snowmen! But don't hit the penguin!", type: 'fling', cfg: {
      targets: ['⛄'], friend: '🐧', friendName: 'penguin', goal: 6, lines: { hit: ['Bonk!', 'Great shot!', 'Splat! Got one!'], friend: ['Oops! Not the penguin! Aim for the snowmen!', 'Eek! The penguin ducked!'] } }, sticker: '☃️' },
    { icon: '🌈', title: 'Rainbow Painting', say: 'Pick a color, then tap the picture to paint it! Make it as colorful as you like!', type: 'paint', cfg: {
      colors: [['Red', '#ff4d6d'], ['Orange', '#ff9f43'], ['Yellow', '#ffd93d'], ['Green', '#4cd964'], ['Blue', '#4da3ff'], ['Purple', '#9b6bff'], ['Pink', '#ff8fd1'], ['Sky blue', '#bfe6ff'], ['Brown', '#b07a4f'], ['White', '#ffffff']],
      lines: { done: 'What a beautiful picture!' } }, sticker: '🌈' },
    { icon: '🐚', title: 'Mermaid Memory', say: 'Help the mermaid find the matching pairs!', type: 'match', cfg: { pairs: ['🧜‍♀️', '🐚', '🐠', '🐙', '🦀', '🐬'], back: '🫧' }, sticker: '🐚' },
    { icon: '🎤', title: 'Sing It Back!', say: 'Listen to the golden microphone, then sing it back! Tap the stars in the same order!', type: 'echo', cfg: {
      pads: [{ e: '⭐', name: 'Yellow star', c: '#ffd166', f: 523 }, { e: '💖', name: 'Pink heart', c: '#ff6fb5', f: 659 }, { e: '💜', name: 'Purple heart', c: '#b892ff', f: 784 }, { e: '💙', name: 'Blue heart', c: '#7bdff2', f: 1047 }],
      from: 2, to: 5, lines: { listen: 'Listen!', you: 'Your turn!', again: "Let's listen again!", good: ['You got it!', 'Beautiful singing!'] } }, sticker: '🎤' },
    { icon: '🎄', title: 'Deck the Tree', say: 'Decorate the Christmas tree! Drag the ornaments onto the tree!', type: 'decorate', cfg: {
      ornaments: ['🔴', '🟡', '🔵', '🟣', '🍬', '🎀', '🔔', '🍭', '🦄', '🍪', '❄️', '🎁', '🧸', '🌈', '🐱', '🧁'], goal: 8, lines: { star: 'Now put the star on top!', done: 'The tree is so beautiful!' } }, sticker: '🎄' },
    { icon: '🐧', title: "Waddles' Fish Slide", say: 'Wheee! Waddles is sliding down the hill! Move your finger to catch ten fish, and miss the rocks!', type: 'slide', cfg: {
      hero: '🐧', goal: 10, lines: { fish: ['Yum!', 'Fishy fishy!'], bump: ['Bump! Watch out for rocks!'] } }, sticker: '🐧' },
    { icon: '❄️', title: 'Snowflake Dots', say: "Let's make a snowflake! Tap the dots in order, from one to twelve!", type: 'dots', cfg: {
      lines: { count: ['One!', 'Two!', 'Three!', 'Four!', 'Five!', 'Six!', 'Seven!', 'Eight!', 'Nine!', 'Ten!', 'Eleven!', 'Twelve!'], done: 'A sparkly snowflake!' } }, sticker: '❄️' },
    { icon: '🎠', title: 'Carousel Puzzle', say: 'Put the carousel picture back together! Drag each piece to its place!', type: 'puzzle', cfg: {
      art: [['🎠', 240, 175, 190], ['🎈', 62, 110, 70], ['🎶', 410, 150, 54], ['✨', 120, 40, 40], ['✨', 330, 46, 34], ['🌸', 70, 290, 40], ['🌸', 410, 292, 40]],
      lines: { place: ['Perfect!', 'That goes there!'], done: 'You fixed the carousel picture!' } }, sticker: '🎠' },
    { icon: '🦌', title: 'Reindeer Peekaboo', say: 'Rudy and his friends are playing peekaboo in the snow! Tap the reindeer when they pop up!', type: 'peek', cfg: {
      hero: '🦌', goal: 12, lines: { boop: ['Boop!', 'Peekaboo!', 'Got you!'], gold: 'Sparkly Rudy! Two points!', done: 'You found all the reindeer! Rudy says thank you!' } }, sticker: '🦌' },
    { icon: '🍪', title: 'Cookies for Santa', say: "It's the night before Christmas Eve! Let's bake cookies for Santa!", type: 'bake', cfg: {
      ingredients: [{ e: '🧈', name: 'Butter' }, { e: '🥚', name: 'Egg' }, { e: '🌾', name: 'Flour' }, { e: '🥛', name: 'Milk' }, { e: '🍫', name: 'Chocolate chips' }],
      cookies: 6,
      sprinkles: [['Rainbow', 'conic-gradient(#ff4d6d, #ffd93d, #4cd964, #4da3ff, #9b6bff, #ff4d6d)'], ['Pink', '#ff8fd1'], ['Red', '#ff4d6d'], ['Green', '#4cd964'], ['Blue', '#4da3ff'], ['Yellow', '#ffd93d'], ['White', '#ffffff']],
      lines: {
        add: 'Put everything in the bowl!', names: ['Butter!', 'An egg!', 'Flour!', 'Milk!', 'Chocolate chips!'],
        stir: 'Now stir it around and around!', cut: 'Tap the dough to cut out six cookies!', bake: 'Into the oven! Tap the oven to bake them!',
        ding: 'Ding! The cookies are ready!', sprinkle: 'Now put sprinkles on every cookie!', done: 'Yummy! Santa will love these cookies!' } }, sticker: '🍪' },
    { icon: '🛷', title: 'Christmas Eve!', say: "It's Christmas Eve! Help Santa drop the presents down the chimneys! Tap to drop!", type: 'sleigh', cfg: {
      goal: 6, lines: { good: ['Ho ho ho! Right down the chimney!', 'Special delivery!'], miss: 'Oops! Try the next house!', done: 'All the presents are delivered! Sleep tight, Neko!' } }, sticker: '🎅' },
    { icon: '🎁', title: 'Merry Christmas, Neko!', say: 'Merry Christmas, Neko! Rub the wrapping paper to unwrap your presents!', type: 'unwrap', cfg: {
      items: [{ e: '🦄', say: 'A unicorn, just for you!' }, { e: '🧜‍♀️', say: 'A mermaid friend!' }, { e: '🎅', say: 'Ho ho ho! Merry Christmas, Neko!' }],
      papers: [['#e63946', '#ff8fa3'], ['#2fb36f', '#a8f0c6'], ['#3a86ff', '#a9cbff']] }, sticker: '🎁' },
  ].map((d, i) => Object.assign(d, { d: i + 1 }));

  // The 3D toy each day unlocks (models live in shared/toys.js, keyed by day number).
  const TOYS = [
    ['Twinkle the star', "Hi! I'm Twinkle the star! I light up the sky!"],
    ['Marina the mermaid', "Hi Neko! I'm Marina the mermaid! Splish splash!"],
    ['Sparkle the unicorn', "I'm Sparkle the unicorn! Let's fly over the rainbow!"],
    ['Kicky the taekwondo kid', "Hi-yah! I'm Kicky! Let's practice our kicks!"],
    ['Ozosnel', "Neigh! I'm Ozosnel, Sinterklaas's horse! Thank you for the carrot!"],
    ['Chocolate letter N', "I'm a chocolate letter N, for Neko! Yum yum!"],
    ['Twirl the dancer', "I'm Twirl! Let's dance and spin around!"],
    ['Pip the rescue pup', "Woof woof! I'm Pip the rescue pup! Ready for action!"],
    ['Lovey the heart', "I'm Lovey! I love you, Neko!"],
    ['Bobby the balloon', "I'm Bobby the balloon! Wheee, I can float!"],
    ['Mittens the kitty', "Meow! I'm Mittens! Want to play in the dollhouse?"],
    ['Jingle the elf', "Jingle jingle! I'm Jingle the elf! My sharp elf eyes check every toy!"],
    ['Gold medal', "You're a champion, Neko! Gold medal!"],
    ['Flurry the snowman', "Brrr! I'm Flurry the snowman! I love snow days!"],
    ['Rainbow', "I'm a rainbow! Red, orange, yellow, green, blue, and purple!"],
    ['Pearl the shell', "I'm Pearl! I live at the bottom of the sea!"],
    ['Golden microphone', "I'm the golden microphone! Sing it loud!"],
    ['Christmas tree', "I'm the Christmas tree! Look at my shiny ornaments!"],
    ['Waddles the penguin', "Waddle waddle! I'm Waddles the penguin!"],
    ['Crystal the snowflake', "I'm Crystal the snowflake! No two snowflakes are the same!"],
    ['Carousel pony', "I'm the carousel pony! Round and round we go!"],
    ['Rudy the reindeer', "I'm Rudy the reindeer! Thanks for the yummy snacks!"],
    ['Chip the cookie', "I'm Chip the cookie! Santa says I'm the yummiest!"],
    ['Santa', 'Ho ho ho! Merry Christmas, Neko!'],
    ['The big present', "Surprise! I'm the big present! Merry Christmas!"],
  ];
  DAYS.forEach((d, i) => { d.toy = { name: TOYS[i][0], line: TOYS[i][1] }; });

  // Fixed lines the engine says (must match exactly what advent.js asks for).
  const PHRASES = {
    match: 'You found a match!',
    korean: [['하나', 'Hana!'], ['둘', 'Dul!'], ['셋', 'Set!'], ['넷', 'Net!'], ['다섯', 'Daseot!'], ['여섯', 'Yeoseot!'], ['일곱', 'Ilgop!']],
    broke: 'Hi-yah! You broke it!',
    freeze: 'Freeze!',
    newSticker: 'Yay! You got a new sticker!',
    newStickerNote: 'Yay! You got a new sticker! And there is a special note for you!',
    again: 'Great job!',
    againNote: 'Great job! And there is a special note for you!',
    notYet: (n) => (n === 1 ? 'Not yet! Just 1 more sleep!' : `Not yet! ${n} more sleeps!`),
    notYetMax: 60,
    toyLocked: (d) => `Open door ${d} to find me!`,
    toyBoxHello: 'Welcome to your toy box! Spin the merry-go-round!',
    villageHello: 'Welcome to the snow village! All your toys came out to play!',
    streetHello: 'Welcome to the snowy street! All your toys came out to play!',
    hillHello: 'Welcome to the snowy hill! All your toys came out to play!',
    tricks: ['Wheee!', 'Ta-da!', 'Again! Again!'],
  };

  // Every line that needs an audio file.
  function allLines() {
    const out = new Set();
    for (const d of DAYS) {
      out.add(d.say);
      const c = d.cfg || {};
      if (c.a) out.add(c.a);
      out.add(d.toy.line);
      out.add(PHRASES.toyLocked(d.d));
      if (c.reveal) out.add(c.reveal);
      (c.moves || []).forEach((m) => out.add(m));
      (c.options || []).forEach((o) => out.add(o.say));
      (c.steps || []).forEach((o) => out.add(o.say));
      (c.items || []).forEach((o) => o.say && out.add(o.say));
      Object.values(c.lines || {}).flat().forEach((t) => out.add(t));
    }
    PHRASES.korean.forEach(([, r]) => out.add(r));
    ['match', 'broke', 'freeze', 'newSticker', 'newStickerNote', 'again', 'againNote'].forEach((k) => out.add(PHRASES[k]));
    for (let n = 1; n <= PHRASES.notYetMax; n++) out.add(PHRASES.notYet(n));
    out.add(PHRASES.toyBoxHello); out.add(PHRASES.villageHello); out.add(PHRASES.streetHello); out.add(PHRASES.hillHello); PHRASES.tricks.forEach((t) => out.add(t));
    return [...out];
  }

  g.ADVENT_DAYS = DAYS;
  g.ADVENT_PHRASES = PHRASES;
  if (typeof module !== 'undefined') module.exports = { DAYS, PHRASES, allLines };
})(typeof window !== 'undefined' ? window : globalThis);
