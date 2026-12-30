// The assistant inside the game. It is scripted (the game works without internet):
// a clear prompt gets the fix, a vague one gets a question back.

export function createAssistant(project) {
  let prompts = 0, fixed = false, stars = 0;

  const testLines = () => project.tests.map((name, i) => (!fixed && project.failing.includes(i) ? `✗ ${name}` : `✓ ${name}`));
  const summary = () => (fixed ? `${project.tests.length} passed` : `${project.failing.length} failed, ${project.tests.length - project.failing.length} passed`);

  return {
    get fixed() { return fixed; },
    get stars() { return stars; },
    get prompts() { return prompts; },
    testRun: () => ['$ npm test', ...testLines(), summary()],
    reply(text) {
      prompts += 1;
      const namesFile = text.toLowerCase().includes(project.target.split('.')[0]);
      const problem = project.words.problem.test(text), expected = project.words.expected.test(text);
      const wantsFix = /fix|bug|wrong|make|change|update|should|must/i.test(text);
      const read = [`Read ${project.target}`, `Read ${project.target.replace('.js', '.test.js')}`];

      if (fixed) return { steps: ['Run npm test'], text: 'The ticket is done and all tests pass. Submit it.', tests: true };
      if (/test|run/i.test(text) && !wantsFix) return { steps: ['Run npm test'], text: `Result: ${summary()}.`, tests: true };
      if (/explain|what|why|how/i.test(text) && !wantsFix) {
        return { steps: read, text: `The ticket says: "${project.ticket}" Tell me what is wrong and what should happen, and I will fix it.` };
      }
      if (!(problem && (expected || wantsFix))) {
        return { steps: [], text: 'I need a bit more to go on. What is going wrong, and what should happen instead? Naming the file helps too.' };
      }
      fixed = true;
      stars = Math.max(1, 1 + Number(namesFile) + Number(expected) - (prompts - 1));
      return { steps: [...read, `Edit ${project.target}`, 'Run npm test'], text: project.reason, code: project.fixed, tests: true };
    },
  };
}
