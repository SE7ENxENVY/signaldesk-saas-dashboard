import { env, pipeline } from "@huggingface/transformers";

env.allowLocalModels = false;
type Input = { question: string; projects: { id: string; text: string }[] };
type Extractor = (text: string | string[], options: { pooling: "mean"; normalize: boolean }) => Promise<{ data: ArrayLike<number> }>;
let extractor: Promise<Extractor> | undefined;
self.onmessage = async (event: MessageEvent<Input>) => {
  try {
    self.postMessage({ type: "progress", message: "Loading the language model…" });
    extractor ??= pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2", { dtype: "q8", device: "wasm" }) as unknown as Promise<Extractor>;
    const embed = await extractor;
    const { question, projects } = event.data;
    if (!projects.length) { self.postMessage({ type: "results", matches: [] }); return; }
    const vectors = await embed([question, ...projects.map(p => p.text)], { pooling: "mean", normalize: true });
    const dimensions = vectors.data.length / (projects.length + 1);
    const matches = projects.map((p, i) => {
      let score = 0;
      for (let j = 0; j < dimensions; j++) score += vectors.data[j] * vectors.data[(i + 1) * dimensions + j];
      return { id: p.id, score };
    }).sort((a, b) => b.score - a.score).slice(0, 3);
    self.postMessage({ type: "results", matches });
  } catch {
    extractor = undefined;
    self.postMessage({ type: "error", message: "The local AI model could not load. Check your connection and try again." });
  }
};
