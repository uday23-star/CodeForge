import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeAgainstTests, getRuntimes, normalizeOutput } from './executor.js';
import { wrapWithHarnessIfNeeded } from './harness.js';
import { PROBLEMS } from './problems.js';
import { visualizeExecution } from './visualizer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: Date.now() });
});

app.get('/api/runtimes', (_req, res) => {
  res.json({ runtimes: getRuntimes() });
});

app.get('/api/problems', (_req, res) => {
  const summary = PROBLEMS.map(({ id, title, difficulty, category, tags, acceptanceRate }) => ({
    id,
    title,
    difficulty,
    category,
    tags,
    acceptanceRate,
  }));
  res.json({ problems: summary });
});

app.get('/api/problems/:id', (req, res) => {
  const problem = PROBLEMS.find((p) => p.id === req.params.id);
  if (!problem) {
    return res.status(404).json({ error: 'Problem not found' });
  }
  const sampleTestCases = problem.testCases.filter((tc) => tc.isSample);
  res.json({
    ...problem,
    testCases: sampleTestCases,
    totalTestCount: problem.testCases.length,
  });
});

function buildVerdictPayload(execution, isCustom = false) {
  const { engine, compile, results } = execution;
  if (!compile.success) {
    return {
      verdict: 'Compile Error',
      engine,
      compile,
      passedCount: 0,
      totalCount: 0,
      totalTimeMs: compile.durationMs,
      testResults: [],
      diagnostics: compile.diagnostics,
    };
  }

  let passedCount = 0;
  let overallVerdict = isCustom ? 'Executed' : 'Accepted';
  let totalTimeMs = compile.durationMs;
  const allDiagnostics = [];

  const testResults = results.map(({ tc, run }) => {
    totalTimeMs += run.durationMs;
    if (run.diagnostics?.length) {
      allDiagnostics.push(...run.diagnostics);
    }

    let status = 'Accepted';
    if (run.timedOut) {
      status = 'Time Limit Exceeded';
      if (overallVerdict === 'Accepted' || overallVerdict === 'Executed') overallVerdict = 'Time Limit Exceeded';
      const timeoutDiag = {
        line: 1,
        column: 1,
        severity: 'error',
        errorType: 'TimeLimitExceeded',
        message: 'Program exceeded the 5-second execution time limit.',
        hint: 'Check for an infinite loop or missing base case. Click Visualize to trace up to 1000 steps.',
      };
      allDiagnostics.push(timeoutDiag);
      run.diagnostics = [...(run.diagnostics || []), timeoutDiag];
    } else if (run.exitCode !== 0) {
      status = 'Runtime Error';
      if (overallVerdict === 'Accepted' || overallVerdict === 'Executed') overallVerdict = 'Runtime Error';
    } else if (!isCustom) {
      const actualNorm = normalizeOutput(run.stdout);
      const expectedNorm = normalizeOutput(tc.expectedOutput);
      if (actualNorm === expectedNorm) {
        passedCount++;
      } else {
        status = 'Wrong Answer';
        if (overallVerdict === 'Accepted') overallVerdict = 'Wrong Answer';
      }
    } else {
      status = 'Executed';
      passedCount++;
    }

    return {
      id: tc.id,
      label: tc.label,
      isSample: tc.isSample,
      status,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      actualOutput: run.stdout,
      stderr: run.stderr,
      durationMs: run.durationMs,
      exitCode: run.exitCode,
      diagnostics: run.diagnostics,
    };
  });

  return {
    verdict: overallVerdict,
    engine,
    compile,
    passedCount,
    totalCount: testResults.length,
    totalTimeMs,
    testResults,
    diagnostics: allDiagnostics,
  };
}

app.post('/api/run', async (req, res) => {
  try {
    const { problemId, language, code, customInput } = req.body || {};
    if (!language || typeof code !== 'string') {
      return res.status(400).json({ error: 'language and code are required' });
    }

    let testCases = [];
    const isCustom = typeof customInput === 'string' || problemId === 'playground';
    if (isCustom) {
      testCases = [{ id: 1, label: 'Custom Input', input: customInput || '', expectedOutput: '', isSample: true }];
    } else {
      const problem = PROBLEMS.find((p) => p.id === problemId);
      if (!problem) return res.status(404).json({ error: 'Problem not found' });
      testCases = problem.testCases.filter((tc) => tc.isSample);
    }

    const runnableCode = isCustom ? code : wrapWithHarnessIfNeeded(code, language, problemId);
    const execution = await executeAgainstTests({ language, code: runnableCode, testCases });
    return res.json(buildVerdictPayload(execution, isCustom));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/submit', async (req, res) => {
  try {
    const { problemId, language, code } = req.body || {};
    if (!problemId || !language || typeof code !== 'string') {
      return res.status(400).json({ error: 'problemId, language, and code are required' });
    }
    const problem = PROBLEMS.find((p) => p.id === problemId);
    if (!problem) return res.status(404).json({ error: 'Problem not found' });

    const runnableCode = wrapWithHarnessIfNeeded(code, language, problemId);
    const execution = await executeAgainstTests({
      language,
      code: runnableCode,
      testCases: problem.testCases,
    });
    return res.json(buildVerdictPayload(execution, false));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/visualize', async (req, res) => {
  try {
    const { problemId, language, code, customInput } = req.body || {};
    if (!language || typeof code !== 'string') {
      return res.status(400).json({ error: 'language and code are required' });
    }
    let stdin = customInput;
    if (stdin === undefined && problemId && problemId !== 'playground') {
      const problem = PROBLEMS.find((p) => p.id === problemId);
      stdin = problem?.testCases?.[0]?.input || '';
    }
    const trace = await visualizeExecution({ language, code, problemId, stdin: stdin || '' });
    return res.json(trace);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

const distPath = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`CodeForge Studio server running at http://localhost:${PORT}`);
});
