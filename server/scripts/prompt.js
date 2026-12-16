import readline from 'node:readline';

/** Asks a question on the terminal. With hidden: true nothing typed is shown (for passwords). */
export function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => { if (s.startsWith(question)) rl.output.write(s); else if (s.includes('\n') || s.includes('\r')) rl.output.write('\n'); };
    }
    rl.question(question, (answer) => { rl.close(); resolve(answer.trim()); });
  });
}
