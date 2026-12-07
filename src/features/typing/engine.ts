import { romajiGroups } from "./romaji";
import type { Question } from "../../types";
import config from "../../data/settings.json";
interface Node {
  edges: Map<string, number>;
  epsilon: number[];
}
export interface KeyLike {
  key: string;
  repeat?: boolean;
  isComposing?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}
export class TypingEngine {
  private nodes: Node[] = [];
  private active: number[] = [];
  private end = 0;
  private alphabet = new Set<string>();
  typed = "";
  constructor(readonly question: Question) {
    this.nodes.push({ edges: new Map(), epsilon: [] });
    const groups =
      question.inputType === "literal"
        ? Array.from(question.reading).map((x) => [x])
        : romajiGroups(question.reading);
    let start = 0;
    for (const options of groups) {
      const tails: number[] = [];
      for (const word of options) {
        let at = start;
        for (const char of word) {
          this.alphabet.add(char);
          let next = this.nodes[at].edges.get(char);
          if (next === undefined) {
            next = this.nodes.length;
            this.nodes.push({ edges: new Map(), epsilon: [] });
            this.nodes[at].edges.set(char, next);
          }
          at = next;
        }
        tails.push(at);
      }
      const next = this.nodes.length;
      this.nodes.push({ edges: new Map(), epsilon: [] });
      for (const tail of tails) this.nodes[tail].epsilon.push(next);
      start = next;
    }
    this.end = start;
    this.active = this.closure([0]);
  }
  private closure(ids: number[]): number[] {
    const seen = new Set(ids);
    const queue = [...ids];
    for (let i = 0; i < queue.length; i++)
      for (const n of this.nodes[queue[i]].epsilon)
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
    return [...seen];
  }
  get done() {
    return this.active.includes(this.end);
  }
  get nextKeys() {
    return [
      ...new Set(this.active.flatMap((n) => [...this.nodes[n].edges.keys()])),
    ];
  }
  get remaining(): string {
    // Ordered DFS gives the preferred route and follows the learner's chosen prefix.
    const visit = (id: number, seen: Set<number>): string | null => {
      if (id === this.end) return "";
      if (seen.has(id)) return null;
      const copy = new Set(seen).add(id);
      for (const n of this.nodes[id].epsilon) {
        const tail = visit(n, copy);
        if (tail !== null) return tail;
      }
      for (const [key, n] of this.nodes[id].edges) {
        const tail = visit(n, copy);
        if (tail !== null) return key + tail;
      }
      return null;
    };
    for (const id of this.active) {
      const found = visit(id, new Set());
      if (found !== null) return found;
    }
    return "";
  }
  get graphSize() {
    return this.nodes.length;
  }
  acceptsEvent(e: KeyLike): boolean {
    if (
      this.done ||
      e.repeat ||
      e.isComposing ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.key.length !== 1
    )
      return false;
    return /^[a-zA-Z]$/.test(e.key) || this.alphabet.has(e.key);
  }
  input(raw: string): boolean {
    if (this.done) return false;
    const key =
      this.question.inputType === "romaji" || !config.englishCaseSensitive
        ? raw.toLowerCase()
        : raw;
    const next = this.active.flatMap((n) => {
      const target = this.nodes[n].edges.get(key);
      return target === undefined ? [] : [target];
    });
    if (!next.length) return false;
    this.active = this.closure(next);
    this.typed += raw;
    return true;
  }
}
