import { RwParseError } from "../core/errors";

export class FxpLineCursor {
  private readonly _lines: string[];
  private _pos = 0;

  constructor(content: string) {
    this._lines = content.split("\n").map((l) => l.trim());
  }

  get position(): number {
    return this._pos;
  }

  get atEnd(): boolean {
    return this._pos >= this._lines.length;
  }

  current(): string {
    return this._lines[this._pos] ?? "";
  }

  advance(): void {
    this._pos++;
  }

  skipEmpty(): void {
    while (this._pos < this._lines.length && this._lines[this._pos] === "") this._pos++;
  }

  readField(prefix: string): string {
    this.skipEmpty();
    const line = this.current();
    if (!line.startsWith(prefix)) return "";
    this._pos++;
    return line.slice(prefix.length).trim();
  }

  expectLine(expected: string): void {
    this.skipEmpty();
    if (this.current() === expected) this._pos++;
  }

  requireLine(expected: string, context: string): void {
    this.skipEmpty();
    if (this.current() !== expected) {
      throw new RwParseError(
        `Expected ${expected} ${context} at line ${this._pos + 1}, found ${this.current() || "end of input"}`,
      );
    }
    this._pos++;
  }

  requireNumber(prefix: string, context: string): number {
    this.skipEmpty();
    const line = this.current();
    const text = line.startsWith(prefix) ? line.slice(prefix.length).trim() : "";
    const value = text === "" ? Number.NaN : Number(text);
    if (!Number.isFinite(value)) {
      throw new RwParseError(
        `Missing or invalid ${prefix} ${context} at line ${this._pos + 1}: ${line || "end of input"}`,
      );
    }
    this._pos++;
    return value;
  }

  readCount(prefix: string): number {
    this.skipEmpty();
    const line = this._pos + 1;
    const text = this.readField(prefix);
    const value = Number(text);
    if (!text || !Number.isSafeInteger(value) || value < 0) {
      throw new RwParseError(`Invalid ${prefix.slice(0, -1)} at line ${line}: ${text}`);
    }
    return value;
  }
}
