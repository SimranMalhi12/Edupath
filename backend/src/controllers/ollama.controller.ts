import { Request, Response } from 'express';
import fetch from 'node-fetch';

import Groq, { toFile } from 'groq-sdk';

const OLLAMA_API_URL = 'http://127.0.0.1:11434/api/chat';
const OLLAMA_MODEL = 'gemma2:2b';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const getAIResponse = async (prompt: string) => {
  try {
    // Try Groq first as it's more reliable than local Ollama
    if (process.env.GROQ_API_KEY) {
      console.log('--- Using Groq AI for Interview ---');
      const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'openai/gpt-oss-20b',
        response_format: { type: 'json_object' },
      });
      return JSON.parse(completion.choices[0].message.content || '{}');
    }

    // Fallback to Ollama if GROQ_API_KEY is not available
    console.log('--- Falling back to Ollama for Interview ---');
    const response = await fetch(OLLAMA_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [{ role: 'user', content: prompt }],
        stream: false,
        format: 'json',
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API responded with status ${response.status}`);
    }

    const data = (await response.json()) as { message: { content: string } };
    // The actual JSON content from the model is in the 'message.content' property as a string
    try {
      return JSON.parse(data.message.content);
    } catch (parseError) {
      console.error('Failed to parse JSON response from Ollama:', data.message.content);
      // Return a structured error that the frontend can handle
      return {
        feedback: 'The AI response was not in the correct format. Please try again.',
        nextQuestion: 'Could you please repeat your last answer?',
      };
    }
  } catch (error) {
    console.error('Error communicating with Ollama:', error);
    throw new Error('Failed to get response from AI model.');
  }
};

export const handleMockInterviewChat = async (req: Request, res: Response) => {
  const { history, isFinished, interviewType } = req.body; // Added interviewType

  // --- Specialized System Prompts ---
  const prompts = {
    hr: `You are an expert AI interviewer for an HR (Human Resources) round. Your goal is to assess a candidate's personality, soft skills, and cultural fit. Ask behavioral questions (e.g., 'Tell me about a time you faced a conflict'). Your entire response must be in a valid JSON format like this: {"feedback": "your_feedback", "nextQuestion": "your_next_question"}.`,
    technical: `You are an expert AI technical interviewer for a software engineering role. Your goal is to assess a candidate's technical knowledge and understanding of core computer science concepts (e.g., data structures, algorithms, system design). Your entire response must be in a valid JSON format like this: {"feedback": "your_feedback", "nextQuestion": "your_next_question"}.`,
    coding: `You are an online coding judge generating a single standalone programming problem. Respond with valid JSON only (no markdown, no extra commentary). Output exactly these keys: "type" (always "coding"), "question" (a clear algorithmic problem statement with constraints and an example input/output — zero greetings, zero introductions, zero behavioral questions), "languages" (["javascript", "python", "java"]), and "testCases" (array of 2 objects with "input" and "expectedOutput"). Example format: {"type": "coding", "question": "Given a string s, reverse s and print the result.\\n\\nExample:\\nInput: hello\\nOutput: olleh", "languages": ["javascript", "python", "java"], "testCases": [{"input": "hello", "expectedOutput": "olleh"}, {"input": "edupath", "expectedOutput": "htapude"}]}`,
  };

  const systemPrompt = prompts[interviewType as keyof typeof prompts] || prompts.technical; // Default to technical

  const finalReportPrompt = `The interview is now finished. Based on the entire conversation history, provide a final feedback report. The report should include sections for 'strengths', 'weaknesses', 'areasForImprovement', and an 'overallScore' out of 10. Your entire response must be in a valid JSON format like this: {"finalReport": {"strengths": "...", "weaknesses": "...", "areasForImprovement": "...", "overallScore": ...}}.`;

  try {
    let prompt;
    if (isFinished) {
      prompt = `${finalReportPrompt}\n\nInterview History:\n${JSON.stringify(history, null, 2)}`;
    } else if (history.length === 0) {
      if (interviewType === 'coding') {
        prompt = `${systemPrompt}\n\nGenerate one beginner-to-intermediate algorithmic coding problem (such as Two Sum, Valid Palindrome, FizzBuzz, Anagram Check, Remove Duplicates, or Maximum Subarray). Output only the coding problem statement and test cases.`;
      } else if (interviewType === 'technical') {
        prompt = `${systemPrompt}\n\nAsk one focused software engineering technical question (data structures, algorithms, JavaScript/React, databases, or API design).`;
      } else {
        prompt = `${systemPrompt}\n\nStart the HR interview by asking a warm introductory question like 'Tell me about yourself.'`;
      }
    } else if (interviewType === 'coding') {
      prompt = `${systemPrompt}\n\nPrevious conversation:\n${JSON.stringify(history, null, 2)}\n\nGenerate a new algorithmic coding problem different from previous ones. Output only the coding problem statement and test cases.`;
    } else {
      prompt = `${systemPrompt}\n\nInterview History:\n${JSON.stringify(history, null, 2)}\n\nBased on the last answer, provide feedback and the next question.`;
    }

    const aiResponse = await getAIResponse(prompt);

    if (interviewType === 'coding' && !isFinished && typeof aiResponse?.question === 'string') {
      aiResponse.type = 'coding';
      aiResponse.question = aiResponse.question
        .replace(/^tell me about yourself\.?\s*(then,?\s*)?/i, '')
        .replace(/^(solve the following coding challenge:\s*)/i, '')
        .trim();
    }

    if (isFinished) {
      console.log('--- AI Final Report Response ---', JSON.stringify(aiResponse, null, 2));
      res.json({ finalFeedback: aiResponse.finalReport });
    } else {
      res.json(aiResponse);
    }
  } catch (error) {
    console.error('Error in handleMockInterviewChat:', error);
    res.status(500).json({ message: 'Error processing your request with the AI model.' });
  }
};

export const transcribeAudio = async (req: Request, res: Response) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ message: 'GROQ_API_KEY is not configured.' });
    }
    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file || !file.buffer || file.buffer.length === 0) {
      return res.status(400).json({ message: 'No audio file uploaded.' });
    }

    const mimeType = file.mimetype || 'audio/webm';
    const extension = mimeType.includes('mp4') || mimeType.includes('m4a')
      ? 'm4a'
      : mimeType.includes('wav')
      ? 'wav'
      : mimeType.includes('ogg')
      ? 'ogg'
      : mimeType.includes('mpeg') || mimeType.includes('mp3')
      ? 'mp3'
      : 'webm';
    const filename = file.originalname || `recording.${extension}`;

    const audioFile = await toFile(file.buffer, filename, { type: mimeType });
    const transcription = await groq.audio.transcriptions.create({
      file: audioFile,
      model: 'whisper-large-v3-turbo',
      language: 'en',
    });

    return res.json({ text: (transcription.text || '').trim() });
  } catch (error: any) {
    console.error('Error transcribing audio:', error);
    return res.status(500).json({
      message: error?.message || 'Failed to transcribe audio.',
    });
  }
};
