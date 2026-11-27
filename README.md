# Needleglass

**See what a language model can actually find in the context you packed.**

Needleglass is a client-side lab for packing a retrieval prompt, counting its tokens with the official OpenAI BPE encodings, pricing the call from published list rates, and asking a more interesting question than “does it fit?”: **is the fact you care about even findable?**

A short warranty sentence — the *needle* — is buried in a stack of help-center passages. You can slide it from the start of the window to the end, trim overlapping chunks, or overflow the window until the needle is dropped. The hero numbers update immediately. There is no API key, no backend, and no telemetry. Every judge can try every feature in one click.

**Live demo:** [https://mogzz2008.github.io/needleglass/](https://mogzz2008.github.io/needleglass/)

Built by Mohammad Hoque for [AI OpenBuild 2026](https://ai-openbuild.devpost.com/). MIT licensed.

## Why this exists

Token counters tell you how long a prompt is. They do not tell you that the same 16,080 tokens can be 91% findable at the edge of the window and 35% findable in the middle, or that a pack which almost fills GPT-4o will quietly drop the only passage that answers the question. Needleglass makes those effects visible, using:

- **Exact BPE tokenization** with the public `o200k_base` and `cl100k_base` encodings (the same ranks as OpenAI’s `tiktoken`), including official ChatML wrappers.
- **Official list prices and context windows** snapshotted from OpenAI’s public model pages on 27 November 2026, including GPT-5.4’s long-context multiplier above 272,000 input tokens.
- **A transparent findability prior** shaped like the U-curve in Liu et al., 2023, “[Lost in the Middle](https://arxiv.org/abs/2307.03172).” This is a lab prior, not a measured accuracy for any one model. If the needle was truncated out of the window, findability is zero.
- **Lexical claim support** against the kept context, with an honest failure case: a true paraphrase that shares little wording can be marked weak or unsupported.

## Using the lab

1. Open the [live demo](https://mogzz2008.github.io/needleglass/) (or `npm run serve` after a local clone).
2. Start with **Bloated retrieval**: twelve overlapping help articles, warranty in the middle, GPT-4o.
3. Drag **Needle depth** from 50% to 100%. Tokens and cost stay put; findability jumps from 35% to 91%.
4. Try **Lean retrieve**, then **Japanese pack** (the same warranty uses more `o200k` tokens in Japanese than in English), then **Window overflow** (GPT-4o drops the needle; switch to GPT-5.4 and it fits).
5. Open **Method & limits** for sources, the truncation rule, and the paraphrase failure case.
6. Copy the share link or export a JSON report. State lives in the URL hash.

Sound cues are **off by default**.

## Development

```bash
npm install
npm run lint        # 0 warnings
npm test            # unit tests for tokenization, packing, pricing, findability, support, share links
npm run qa:browser  # headless Chrome, desktop + 390×844, every slider, 0 console errors
npm run serve       # http://127.0.0.1:8080
```

Requires Node 22+ and, for `qa:browser`, Google Chrome (`CHROME` can override the path).

## How the numbers are computed

- **Input tokens** — `gpt-tokenizer` `encodeChat` for the system prompt plus the packed user message, using the selected model’s public encoding (`o200k_base` for the six OpenAI models in the catalog).
- **Input cap** — the model’s published max input, or the context window minus the reserved completion, whichever is tighter.
- **Truncation** — earliest retrieved chunks are dropped first until the pack fits. The system prompt and the question stay.
- **Cost** — official USD per million input and output tokens, times the planned completion and the call volume. Cached-input discounts are listed in the catalog but are not assumed in the hero cost.
- **Findability** — `positionPrior(relPos) = 0.38 + 0.62 * (2 * (relPos - 0.5))^2`, multiplied by a mild `1 / (1 + log10(keptTokens / 1000) * 0.08)` length factor, or `0` if the needle was dropped.
- **Claim support** — longest verbatim phrase coverage, with a lighter lexical backup.

The River Glass help-center corpus is fictional and was written for this lab.

## Credits

- Tokenization: [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer) (MIT), ranks compatible with [tiktoken](https://github.com/openai/tiktoken).
- Pricing and windows: [OpenAI API pricing](https://developers.openai.com/api/docs/pricing) and the GPT-4o, GPT-4o mini, GPT-4.1, GPT-5 mini, GPT-5.4 mini, and GPT-5.4 model pages, 27 November 2026.
- Findability shape: Liu et al., 2023, [arXiv:2307.03172](https://arxiv.org/abs/2307.03172).
- Fonts (SIL OFL): [Atkinson Hyperlegible](https://github.com/googlefonts/atkinson-hyperlegible), [Newsreader](https://github.com/productiontype/Newsreader), [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono). License texts are in `public/fonts/`.

## License

MIT, © 2026 Mohammad Hoque. See [LICENSE](LICENSE).
