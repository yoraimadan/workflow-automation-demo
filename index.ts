import { pathToFileURL } from "node:url";
export type Team = "Facilities" | "IT";
export interface Classifier {
  predict(text: string): Promise<unknown>;
}
export const mock: Classifier = {
  async predict(text) {
    const it = /\b(network|laptop)\b/i.test(text),
      building = /\b(door|pipe)\b/i.test(text);
    return {
      team: it ? "IT" : "Facilities",
      confidence: it === building ? 0.4 : 0.95,
    };
  },
};
function team(value: unknown): value is Team {
  return value === "IT" || value === "Facilities";
}
function validate(value: unknown) {
  if (!value || typeof value !== "object") return;
  const { team: label, confidence } = value as Record<string, unknown>;
  if (
    team(label) &&
    typeof confidence === "number" &&
    confidence >= 0.85 &&
    confidence <= 1
  )
    return label;
}
type Job = {
  text: string;
  state: "queued" | "running" | "review" | Team;
  events: string[];
};
export class Queue {
  #jobs = new Map<string, Job>();
  add(id: string, text: string) {
    if (!/^M\d+$/.test(id) || !text.trim()) throw Error("Invalid request");
    const previous = this.#jobs.get(id);
    if (previous && previous.text !== text) throw Error("Conflicting request");
    if (!previous)
      this.#jobs.set(id, { text, state: "queued", events: ["created"] });
  }
  get(id: string) {
    const job = this.#jobs.get(id);
    if (!job) throw Error("Missing request");
    return { state: job.state, events: [...job.events] };
  }
  async drain(model: Classifier) {
    for (const job of this.#jobs.values()) {
      if (job.state !== "queued") continue;
      job.state = "running";
      for (let attempt = 1; attempt <= 3; attempt++) {
        job.events.push("attempt " + attempt);
        try {
          job.state = validate(await model.predict(job.text)) ?? "review";
          break;
        } catch {
          job.events.push("adapter error");
        }
      }
      if (job.state === "running") job.state = "review";
      job.events.push(job.state);
    }
  }
  approve(id: string, owner: Team) {
    const job = this.#jobs.get(id);
    if (!job || job.state !== "review" || !team(owner))
      throw Error("Invalid approval");
    job.state = owner;
    job.events.push("manual: " + owner);
  }
}
export const examples = [
  ["M1", "Blocked pipe", "Facilities"],
  ["M2", "Laptop freezes", "IT"],
  ["M3", "Door and network", "review"],
  ["M4", "Odd noise", "review"],
  ["M5", "Door stuck", "Facilities"],
  ["M6", "Network down", "IT"],
  ["M7", "Screen flicker", "IT"],
] as const;
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const queue = new Queue();
  for (const [id, text] of examples) queue.add(id, text);
  await queue.drain(mock);
  console.table(
    examples.map(([id, , expected]) => ({
      id,
      expected,
      actual: queue.get(id).state,
    })),
  );
  queue.approve("M7", "IT");
  console.log("Simulated reviewer decision:", queue.get("M7"));
}
