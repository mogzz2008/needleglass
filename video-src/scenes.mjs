// Narrated demo script. Captions and on-screen UI must match the spoken numbers exactly.
// TTS avoids "tiktoken", "ChatML", "o200k", "BPE", and "findability prior".
export const VOICE = 'en-US-AndrewNeural';
export const RATE = '+6%';

export const scenes = [
  {
    id: 'title',
    segs: [
      {
        text: 'This is Needleglass.',
        act: async () => {},
      },
      {
        text: 'See what a language model can actually find in the context you packed.',
        act: async () => {},
      },
    ],
  },
  {
    id: 'hook',
    segs: [
      {
        text: 'Open a typical retrieval pack on GPT-4o, and the window holds sixteen thousand eighty tokens.',
        act: async (h) => {
          await h.hideTitle();
          await h.caption('Bloated retrieval · 16,080 tokens · GPT-4o');
          await h.waitForTokens(16080, 16080);
          await h.scrollTo('html', 0, 400);
        },
      },
      {
        text: 'At list price, one thousand identical calls cost forty-four dollars and twenty cents.',
        act: async (h) => {
          await h.caption('$44.20 for 1,000 calls');
          await h.hover('#hero-cost');
        },
      },
      {
        text: 'The window is only twelve point six percent full. But findability is thirty-five percent, because the warranty sits in the middle.',
        act: async (h) => {
          await h.caption('Window 12.6% full · findability 35%');
          await h.hover('#hero-find');
        },
      },
    ],
  },
  {
    id: 'depth',
    segs: [
      {
        text: 'Slide that same sentence to the end of the window. Tokens and cost do not change.',
        act: async (h) => {
          await h.caption('Needle depth 50% → 100%. Watch findability.');
          await h.scrollTo('#hero-board', -8, 400);
          await h.slideRange('[data-testid="slider-depth"]', 100, 2000);
          await h.waitForFind(0.88, 1);
        },
      },
      {
        text: 'Findability rises to ninety-one percent.',
        act: async (h) => {
          await h.caption('Same 16,080 tokens · findability 91%');
          await h.hover('#hero-find');
        },
      },
    ],
  },
  {
    id: 'lean',
    segs: [
      {
        text: 'A tight retrieve of three passages uses four thousand one hundred fifteen tokens, and costs fourteen dollars and twenty-nine cents.',
        act: async (h) => {
          await h.caption('Lean retrieve · 4,115 tokens · $14.29');
          await h.clickSel('[data-testid="preset-lean"]');
          await h.waitForTokens(4115, 4115);
          await h.scrollTo('#hero-board', -12, 600);
        },
      },
      {
        text: 'Findability is ninety-three percent, with the warranty sitting just before the question.',
        act: async (h) => {
          await h.caption('Findability 93%');
          await h.waitForFind(0.9, 1);
          await h.hover('#hero-find');
        },
      },
    ],
  },
  {
    id: 'japanese',
    segs: [
      {
        text: 'Write the same warranty in Japanese, and the official encoding uses thirty-five tokens, not twenty-four.',
        act: async (h) => {
          await h.caption('English warranty 24 tokens · Japanese warranty 35 tokens');
          await h.clickSel('[data-testid="preset-cjk"]');
          await h.sleep(200);
          await h.clickSel('[data-testid="sample-japanese"]');
          await h.scrollTo('#token-lab', -20, 800);
        },
      },
    ],
  },
  {
    id: 'claims',
    segs: [
      {
        text: 'A sample answer is checked against the kept context. The warranty sentence scores eighty percent, and is marked supported.',
        act: async (h) => {
          await h.caption('Claim support · warranty sentence 80% supported');
          await h.clickSel('[data-testid="preset-bloated"]');
          await h.waitForTokens(16080, 16080);
          await h.scrollTo('#claims', -16, 800);
        },
      },
      {
        text: 'A sentence that never appeared is marked unsupported, at fourteen percent.',
        act: async (h) => {
          await h.caption('Invented sentence 14% · unsupported');
          await h.hover('[data-testid="claim-1"]');
        },
      },
    ],
  },
  {
    id: 'overflow',
    segs: [
      {
        text: 'Now overflow GPT-4o. The lab drops twenty-six early passages so the pack will fit.',
        act: async (h) => {
          await h.caption('Window overflow · 26 passages dropped');
          await h.clickSel('[data-testid="preset-overflow"]');
          await h.waitForFind(0, 0);
          await h.scrollTo('#hero-board', -12, 700);
        },
      },
      {
        text: 'The warranty is gone. Findability is zero percent. The same pack costs three hundred fifteen dollars and sixty-two cents for one thousand calls.',
        act: async (h) => {
          await h.caption('124,648 tokens · $315.62 · findability 0%');
          await h.hover('#hero-find');
        },
      },
    ],
  },
  {
    id: 'end',
    segs: [
      {
        text: 'Switch the model to GPT-5.4, and the warranty fits again.',
        act: async (h) => {
          await h.caption('GPT-5.4 keeps the needle');
          await h.clickSel('[data-testid="model-gpt-5.4"]');
          await h.waitForFind(0.5, 1);
          await h.scrollTo('#hero-board', -12, 500);
        },
      },
      {
        text: 'Every count uses official encodings and published list prices. No API key. Try it yourself.',
        act: async (h) => {
          await h.caption('mogzz2008.github.io/needleglass');
          await h.sleep(400);
          await h.endCard();
        },
      },
    ],
  },
];
