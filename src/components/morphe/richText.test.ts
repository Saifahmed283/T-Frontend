import { describe, expect, it } from "vitest";

import {
  applyInlineFormat,
  applyLineFormat,
  inlineSegments,
  stripMarkup,
} from "./richText";

describe("applyInlineFormat", () => {
  it("wraps the selection and keeps it selected", () => {
    expect(applyInlineFormat("hello world", 0, 5, "bold")).toEqual({
      value: "**hello** world",
      start: 2,
      end: 7,
    });
  });

  it("inserts an empty pair with the caret between the marks", () => {
    expect(applyInlineFormat("", 0, 0, "highlight")).toEqual({
      value: "====",
      start: 2,
      end: 2,
    });
  });

  it("unwraps when the marks sit just outside the selection", () => {
    expect(applyInlineFormat("**hello** world", 2, 7, "bold")).toEqual({
      value: "hello world",
      start: 0,
      end: 5,
    });
  });

  it("unwraps when the selection includes the marks", () => {
    expect(applyInlineFormat("**hello** world", 0, 9, "bold")).toEqual({
      value: "hello world",
      start: 0,
      end: 5,
    });
  });
});

describe("applyLineFormat", () => {
  it("adds bullets to every selected line", () => {
    expect(applyLineFormat("one\ntwo", 0, 7, "bullet").value).toBe("- one\n- two");
  });

  it("toggles bullets back off", () => {
    expect(applyLineFormat("- one\n- two", 0, 11, "bullet").value).toBe("one\ntwo");
  });

  it("numbers lines from one", () => {
    expect(applyLineFormat("one\ntwo", 0, 7, "ordered").value).toBe("1. one\n2. two");
  });

  it("swaps a competing prefix for a quote", () => {
    expect(applyLineFormat("- one", 0, 5, "quote").value).toBe("> one");
  });
});

describe("stripMarkup", () => {
  it("removes inline marks but keeps the words", () => {
    expect(stripMarkup("**Bold**, *italic*, __under__, ==mark==, ~~gone~~, `code`")).toBe(
      "Bold, italic, under, mark, gone, code",
    );
  });

  it("removes block prefixes and headings", () => {
    expect(stripMarkup("## Heading\n> quoted\n- item\n1. step")).toBe("Heading\nquoted\nitem\nstep");
  });

  it("drops fenced code fences but keeps the body", () => {
    expect(stripMarkup("```ts\nconst a = 1;\n```")).toContain("const a = 1;");
  });
});

describe("inlineSegments", () => {
  it("maps each mark to its Word-ready flag", () => {
    expect(inlineSegments("a **b** *c* __d__ ==e== ~~f~~")).toEqual([
      { text: "a " },
      { text: "b", bold: true },
      { text: " " },
      { text: "c", italic: true },
      { text: " " },
      { text: "d", underline: true },
      { text: " " },
      { text: "e", highlight: true },
      { text: " " },
      { text: "f", strike: true },
    ]);
  });

  it("returns the whole string when there is no formatting", () => {
    expect(inlineSegments("plain text")).toEqual([{ text: "plain text" }]);
  });
});
