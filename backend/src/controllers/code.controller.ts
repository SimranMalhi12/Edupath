import { Request, Response } from 'express';
import fetch from 'node-fetch';
import { spawn } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

interface Judge0Submission {
  token: string;
}

interface Judge0Result {
  status_id: number;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  status?: { description: string };
}

const RAPIDAPI_JUDGE0_URL = 'https://judge0-ce.p.rapidapi.com/submissions';
const RAPIDAPI_HOST = 'judge0-ce.p.rapidapi.com';
const EXECUTION_TIMEOUT_MS = 5000;
const MAX_OUTPUT_BYTES = 100 * 1024;

const LANGUAGE_ID_MAP: { [key: string]: number } = {
  javascript: 93, // Node.js
  python: 71, // Python 3
  java: 62, // Java
};

const getSubmissionResult = async (token: string, apiKey: string): Promise<Judge0Result> => {
  const url = `${RAPIDAPI_JUDGE0_URL}/${token}?base64_encoded=false&fields=*`;
  const options = {
    method: 'GET',
    headers: {
      'X-RapidAPI-Host': RAPIDAPI_HOST,
      'X-RapidAPI-Key': apiKey,
    },
  };

  const maxAttempts = 40;
  for (let i = 0; i < maxAttempts; i++) {
    const response = await fetch(url, options);
    const result = (await response.json()) as Judge0Result;
    if (result.status_id > 2) {
      return result;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Code execution timed out.');
};

const runProcess = (
  command: string,
  args: string[],
  options: { cwd: string; stdin?: string; timeoutMs?: number }
): Promise<{ stdout: string; stderr: string; exitCode: number | null; timedOut: boolean }> =>
  new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, options.timeoutMs ?? EXECUTION_TIMEOUT_MS);

    child.stdout.on('data', (chunk: Buffer) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += chunk.toString('utf8');
      }
    });

    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += chunk.toString('utf8');
      }
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr || err.message,
        exitCode: 1,
        timedOut: false,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, exitCode: code, timedOut });
    });

    if (options.stdin) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });

const runLocally = async (
  language: 'javascript' | 'python' | 'java',
  code: string,
  input: string
): Promise<Judge0Result> => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'edupath-code-'));
  try {
    if (language === 'javascript') {
      const filePath = path.join(tempDir, 'main.js');
      await fs.writeFile(filePath, code, 'utf8');
      const result = await runProcess('node', [filePath], { cwd: tempDir, stdin: input });
      if (result.timedOut) {
        return {
          status_id: 5,
          stdout: result.stdout || null,
          stderr: 'Time Limit Exceeded (5s).',
          compile_output: null,
          status: { description: 'Time Limit Exceeded' },
        };
      }
      return {
        status_id: result.exitCode === 0 ? 3 : 11,
        stdout: result.stdout || null,
        stderr: result.stderr || null,
        compile_output: null,
        status: { description: result.exitCode === 0 ? 'Accepted' : 'Runtime Error' },
      };
    }

    if (language === 'python') {
      const filePath = path.join(tempDir, 'main.py');
      await fs.writeFile(filePath, code, 'utf8');
      const result = await runProcess('python', [filePath], { cwd: tempDir, stdin: input });
      if (result.timedOut) {
        return {
          status_id: 5,
          stdout: result.stdout || null,
          stderr: 'Time Limit Exceeded (5s).',
          compile_output: null,
          status: { description: 'Time Limit Exceeded' },
        };
      }
      return {
        status_id: result.exitCode === 0 ? 3 : 11,
        stdout: result.stdout || null,
        stderr: result.stderr || null,
        compile_output: null,
        status: { description: result.exitCode === 0 ? 'Accepted' : 'Runtime Error' },
      };
    }

    // Java: detect public class name or default to Main
    const publicClassMatch = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
    const anyClassMatch = code.match(/class\s+([A-Za-z_][A-Za-z0-9_]*)/);
    const className = publicClassMatch?.[1] || anyClassMatch?.[1] || 'Main';
    const filePath = path.join(tempDir, `${className}.java`);
    await fs.writeFile(filePath, code, 'utf8');

    const compileResult = await runProcess('javac', [filePath], { cwd: tempDir });
    if (compileResult.timedOut) {
      return {
        status_id: 5,
        stdout: null,
        stderr: null,
        compile_output: 'Compilation timed out (5s).',
        status: { description: 'Time Limit Exceeded' },
      };
    }
    if (compileResult.exitCode !== 0) {
      return {
        status_id: 6,
        stdout: null,
        stderr: null,
        compile_output: compileResult.stderr || 'Compilation error.',
        status: { description: 'Compilation Error' },
      };
    }

    const runResult = await runProcess('java', ['-cp', tempDir, className], {
      cwd: tempDir,
      stdin: input,
    });
    if (runResult.timedOut) {
      return {
        status_id: 5,
        stdout: runResult.stdout || null,
        stderr: 'Time Limit Exceeded (5s).',
        compile_output: null,
        status: { description: 'Time Limit Exceeded' },
      };
    }
    return {
      status_id: runResult.exitCode === 0 ? 3 : 11,
      stdout: runResult.stdout || null,
      stderr: runResult.stderr || null,
      compile_output: null,
      status: { description: runResult.exitCode === 0 ? 'Accepted' : 'Runtime Error' },
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
};

export const runCode = async (req: Request, res: Response) => {
  const { code, language, input } = req.body;

  if (!code || !language) {
    return res.status(400).json({ message: 'Code and language are required.' });
  }

  const normalizedLang = String(language).toLowerCase() as 'javascript' | 'python' | 'java';
  const language_id = LANGUAGE_ID_MAP[normalizedLang];
  if (!language_id) {
    return res.status(400).json({ message: `Unsupported language: ${language}` });
  }

  try {
    // 1. Use RapidAPI Judge0 if JUDGE0_API_KEY is configured
    if (process.env.JUDGE0_API_KEY) {
      const submissionResponse = await fetch(`${RAPIDAPI_JUDGE0_URL}?base64_encoded=false&wait=false`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RapidAPI-Host': RAPIDAPI_HOST,
          'X-RapidAPI-Key': process.env.JUDGE0_API_KEY,
        },
        body: JSON.stringify({
          language_id,
          source_code: code,
          stdin: input || '',
        }),
      });

      const submissionData = (await submissionResponse.json()) as Judge0Submission;
      if (!submissionData.token) {
        throw new Error('Failed to create Judge0 submission.');
      }

      const result = await getSubmissionResult(submissionData.token, process.env.JUDGE0_API_KEY);
      return res.status(200).json(result);
    }

    // 2. Local runtime execution for development (Node.js / Python / Java installed on this PC)
    if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_LOCAL_CODE_EXEC === 'true') {
      const result = await runLocally(normalizedLang, code, input || '');
      return res.status(200).json(result);
    }

    return res.status(500).json({
      message: 'Code execution service is not configured for production.',
    });
  } catch (error: any) {
    console.error('Error executing code:', error);
    return res.status(500).json({
      message: error?.message || 'An error occurred while running the code.',
    });
  }
};
