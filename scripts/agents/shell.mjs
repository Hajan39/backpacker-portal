/**
 * Splits a shell command into the programs it runs, so that a rule looks at what
 * is executed and not at a commit message or a search that mentions it.
 */
const HEREDOC =
  /<<-?\s*(['"]?)([\w.-]+)\1([^\n]*)\n[\s\S]*?\n[ \t]*\2(?=\n|$)/g;
const ASSIGNMENT = /^[A-Za-z_]\w*=/;
const SPACE = /\s/;
const SEPARATORS = new Set([";", "&", "|", "\n", "(", ")"]);
/** Programs that only start another one. */
const WRAPPERS = new Set([
  "sudo",
  "env",
  "command",
  "exec",
  "nohup",
  "time",
  "timeout",
  "xargs",
  "npx",
  "then",
  "do",
  "else",
  "if",
  "while",
  "!",
  "{",
]);
/** An option, or the seconds of timeout. */
const BELONGS_TO_WRAPPER = /^(-|\d+[smh]?$)/;
const VERSION = /(?<=.)@.*$/;
const SHELLS = new Set(["bash", "sh", "zsh"]);
const RUNS_TEXT = /^-\w*c$/;
const INSIDE = /\$\(([^()]*)\)|`([^`]*)`/g;

/** @returns {{ words: string[], writes: string[] }[]} */
function split(command) {
  const parts = [];
  let words = [];
  let writes = [];
  let word = null;
  let redirect = false;
  const endWord = () => {
    if (word !== null) {
      (redirect ? writes : words).push(word);
      redirect = false;
    }
    word = null;
  };
  const endPart = () => {
    endWord();
    if (words.length > 0 || writes.length > 0) {
      parts.push({ words, writes });
    }
    words = [];
    writes = [];
  };
  for (let at = 0; at < command.length; at++) {
    const letter = command[at];
    if (letter === "\\") {
      at++;
      if (command[at] !== "\n") {
        word = (word ?? "") + (command[at] ?? "");
      }
    } else if (letter === "'" || letter === '"') {
      word ??= "";
      at++;
      while (at < command.length && command[at] !== letter) {
        if (letter === '"' && command[at] === "\\") {
          at++;
        }
        word += command[at] ?? "";
        at++;
      }
    } else if (letter === "#" && word === null) {
      while (at + 1 < command.length && command[at + 1] !== "\n") {
        at++;
      }
    } else if (letter === ">") {
      if (word !== null && Number.isInteger(Number(word))) {
        word = null; // The number of a stream, as in 2>.
      }
      endWord();
      if (command[at + 1] === ">" || command[at + 1] === "|") {
        at++;
      }
      if (command[at + 1] === "&") {
        at++; // To another stream: the word that follows is no file.
        while (
          command[at + 1] &&
          !SPACE.test(command[at + 1]) &&
          !SEPARATORS.has(command[at + 1])
        ) {
          at++;
        }
      } else {
        redirect = true;
      }
    } else if (SEPARATORS.has(letter)) {
      endPart();
    } else if (SPACE.test(letter)) {
      endWord();
    } else {
      word = (word ?? "") + letter;
    }
  }
  endPart();
  return parts;
}

/** What runs: the program, its arguments, variables set for it, files written. */
export function programs(command, depth = 0) {
  if (depth > 3) {
    return [];
  }
  const text = command.replace(HEREDOC, "$3");
  const found = split(text).flatMap(({ words, writes }) => {
    const variables = [];
    let at = 0;
    // `sudo -E env A=1 git push`: the program is git.
    while (
      at < words.length &&
      (ASSIGNMENT.test(words[at]) ||
        WRAPPERS.has(words[at]) ||
        (at > 0 && BELONGS_TO_WRAPPER.test(words[at])))
    ) {
      if (ASSIGNMENT.test(words[at])) {
        variables.push(words[at]);
      }
      at++;
    }
    const name = (words[at] ?? "").split("/").at(-1).replace(VERSION, "");
    const args = words.slice(at + 1);
    const one = { name, args, variables, writes };
    const option = SHELLS.has(name)
      ? args.findIndex((arg) => RUNS_TEXT.test(arg))
      : -1;
    return option < 0
      ? [one]
      : [one, ...programs(args[option + 1] ?? "", depth + 1)];
  });
  const inner = [...text.matchAll(INSIDE)].flatMap(([, a, b]) =>
    programs(a ?? b ?? "", depth + 1)
  );
  return [...found, ...inner];
}
