import type { DocLink } from "../shared/contracts";

const TUTORIAL = "https://docs.python.org/3/tutorial";

const TOPICS: { label: string; url: string; keywords: string[] }[] = [
  {
    label: "Python docs: for statements",
    url: `${TUTORIAL}/controlflow.html#for-statements`,
    keywords: ["loop", "loops", "iteration", "for", "while"],
  },
  {
    label: "Python docs: defining functions",
    url: `${TUTORIAL}/controlflow.html#defining-functions`,
    keywords: ["function", "functions", "def", "parameter", "parameters", "argument", "arguments", "return"],
  },
  {
    label: "Python docs: lists",
    url: `${TUTORIAL}/datastructures.html#more-on-lists`,
    keywords: ["list", "lists", "append", "comprehension", "comprehensions"],
  },
  {
    label: "Python docs: dictionaries",
    url: `${TUTORIAL}/datastructures.html#dictionaries`,
    keywords: ["dictionary", "dictionaries", "dict"],
  },
  {
    label: "Python docs: classes",
    url: `${TUTORIAL}/classes.html`,
    keywords: ["class", "classes", "object", "objects", "inheritance", "constructor", "method", "methods"],
  },
  {
    label: "Python docs: errors and exceptions",
    url: `${TUTORIAL}/errors.html`,
    keywords: ["exception", "exceptions", "try", "except", "error", "errors", "raise"],
  },
];

/**
 * Official documentation links for the concepts the tutor identified. Matches
 * whole words, so "registry" does not count as "try". Python only for now.
 */
export function getDocLinks(concepts: string[], languageId: string): DocLink[] {
  if (languageId !== "python") {
    return [];
  }

  const words = new Set(concepts.join(" ").toLowerCase().match(/[a-z]+/g) ?? []);
  return TOPICS.filter((topic) => topic.keywords.some((k) => words.has(k))).map(
    ({ label, url }) => ({ label, url })
  );
}
