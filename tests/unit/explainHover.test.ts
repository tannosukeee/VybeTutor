import { beforeEach, describe, expect, it, vi } from "vitest";

// A small stand-in for the parts of the vscode API the hover provider uses.
const fake = vi.hoisted(() => {
  class Position {
    constructor(public line: number, public character: number) {}
    isBefore(other: Position): boolean {
      return this.line < other.line || (this.line === other.line && this.character < other.character);
    }
  }
  class Range {
    constructor(public start: Position, public end: Position) {}
    get isEmpty(): boolean {
      return this.start.line === this.end.line && this.start.character === this.end.character;
    }
    contains(p: Position): boolean {
      return !p.isBefore(this.start) && !this.end.isBefore(p);
    }
  }
  class Selection extends Range {}
  class MarkdownString {
    value = "";
    isTrusted: boolean | { enabledCommands: readonly string[] } | undefined;
    supportHtml = false;
    appendMarkdown(text: string): this {
      this.value += text;
      return this;
    }
  }
  class Hover {
    constructor(public contents: MarkdownString, public range?: Range) {}
  }
  const window: { activeTextEditor: unknown } = { activeTextEditor: undefined };
  return { Position, Range, Selection, MarkdownString, Hover, window };
});

vi.mock("vscode", () => fake);

import { ExplainHoverProvider } from "../../src/providers/ExplainHoverProvider";

const { Position, Selection } = fake;

function makeDocument(uri: string, lines: string[]) {
  return {
    uri: { toString: () => uri },
    getText: (range: InstanceType<typeof fake.Range>) => {
      if (range.start.line !== range.end.line) {
        throw new Error("test documents only support single-line selections");
      }
      return lines[range.start.line].slice(range.start.character, range.end.character);
    },
  };
}

const doc = makeDocument("file:///a.ts", ["const total = items.length;", "     "]);
const otherDoc = makeDocument("file:///b.ts", ["const total = items.length;"]);
const token = {} as never;

function select(document: unknown, line: number, from: number, to: number) {
  fake.window.activeTextEditor = {
    document,
    selection: new Selection(new Position(line, from), new Position(line, to)),
  };
}

function hoverAt(document: unknown, line: number, character: number) {
  return new ExplainHoverProvider().provideHover(document as never, new Position(line, character) as never, token);
}

beforeEach(() => {
  fake.window.activeTextEditor = undefined;
});

describe("ExplainHoverProvider", () => {
  it("shows only the Explain link when the mouse is inside the selection", () => {
    select(doc, 0, 6, 11); // "total"
    const hover = hoverAt(doc, 0, 8) as unknown as InstanceType<typeof fake.Hover>;

    expect(hover).not.toBeNull();
    expect(hover.contents.value).toBe("[Explain this code](command:vybeTutor.explainSelection)");
    expect(hover.range).toBe((fake.window.activeTextEditor as { selection: unknown }).selection);
  });

  it("shows nothing when the mouse is outside the selection", () => {
    select(doc, 0, 6, 11);
    expect(hoverAt(doc, 0, 20)).toBeNull();
  });

  it("shows nothing when nothing is selected", () => {
    select(doc, 0, 8, 8);
    expect(hoverAt(doc, 0, 8)).toBeNull();
  });

  it("shows nothing when there is no active editor", () => {
    expect(hoverAt(doc, 0, 8)).toBeNull();
  });

  it("shows nothing when the selection is only whitespace", () => {
    select(doc, 1, 0, 5);
    expect(hoverAt(doc, 1, 2)).toBeNull();
  });

  it("shows nothing for a document other than the active editor's", () => {
    select(doc, 0, 6, 11);
    expect(hoverAt(otherDoc, 0, 8)).toBeNull();
  });

  it("has exactly one command link and trusts only explainSelection", () => {
    select(doc, 0, 6, 11);
    const hover = hoverAt(doc, 0, 8) as unknown as InstanceType<typeof fake.Hover>;

    expect(hover.contents.value.match(/\(command:[^)]*\)/g)).toEqual([
      "(command:vybeTutor.explainSelection)",
    ]);
    expect(hover.contents.isTrusted).toEqual({ enabledCommands: ["vybeTutor.explainSelection"] });
    expect(hover.contents.supportHtml).toBe(false);
  });
});
