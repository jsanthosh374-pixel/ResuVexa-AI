import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'node:crypto';
import { db } from './db.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('Gemini API key is not configured on the server. Please set GEMINI_API_KEY in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL = 'gemini-4-hydrogen';

function logAiUsage(userId: string, feature: string) {
  try {
    db.prepare('INSERT INTO ai_usage_logs (id, user_id, feature, model, created_at) VALUES (?, ?, ?, ?, ?)').run(
      `ai-${crypto.randomUUID()}`,
      userId,
      feature,
      MODEL,
      new Date().toISOString()
    );
  } catch {
    // Non-blocking telemetry
  }
}

async function generateJson<T>(
  userId: string,
  feature: string,
  systemInstruction: string,
  prompt: string,
  responseSchema: Record<string, unknown>
): Promise<T> {
  const ai = getGeminiClient();
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
      const text = (response.text ?? '').trim();
      if (!text) {
        throw new Error('Empty response returned from Gemini API.');
      }
      logAiUsage(userId, feature);
      return JSON.parse(text) as T;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403') || msg.includes('400')) {
        break;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  throw lastError instanceof Error ? lastError : new Error('AI request failed.');
}

export async function aiResumeAssist(
  userId: string,
  params: {
    action:
      | 'generate_summary'
      | 'generate_objective'
      | 'improve_bullets'
      | 'rewrite_professional'
      | 'fix_grammar'
      | 'achievement_focus'
      | 'suggest_skills'
      | 'generate_project_desc';
    targetRole: string;
    content: string;
    context?: string;
  }
) {
  const systemInstruction =
    'You are ResuVexa AI, an honest, crisp executive resume editor. Never invent false job titles, fake degrees, fake metrics, or fabricated employers. Only refine, structure, clarify, and strengthen the factual information provided by the user. If metrics are absent, suggest placeholders like [X%] only when advising, or emphasize concrete qualitative impact without inventing numbers.';

  const prompt = `Action requested: ${params.action}
Target Role: ${params.targetRole || 'General Professional'}
User Input Content:
${params.content}

Additional Profile Context:
${params.context || 'None provided'}

Return helpful, immediately usable output for the requested action.`;

  return generateJson<{
    resultText: string;
    items: string[];
    explanation: string;
  }>(userId, `resume_assist:${params.action}`, systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      resultText: { type: Type.STRING, description: 'Primary rewritten text, summary, objective, or project description.' },
      items: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'List of improved bullet points or suggested skills.',
      },
      explanation: { type: Type.STRING, description: 'Brief explanation of improvements made.' },
    },
    required: ['resultText', 'items', 'explanation'],
  });
}

export async function aiAnalyzeATS(
  userId: string,
  params: { resumeText: string; targetRole?: string }
) {
  const systemInstruction =
    'You are an objective, thorough ATS (Applicant Tracking System) resume auditor. Evaluate ONLY the text provided. Never fabricate experience or claim that any score guarantees passing every employer ATS. Provide realistic, actionable, honest category scores (0-100) and concrete before/after examples derived from the actual resume text.';

  const prompt = `Target Role (if specified): ${params.targetRole || 'Not specified — evaluate general professional readiness'}

Resume Content:
${params.resumeText.slice(0, 18000)}

Perform a comprehensive ATS analysis across all 9 dimensions and provide concrete strengths, weaknesses, missing keywords, improvement recommendations, and before/after rewrite examples based directly on sentences found in this resume.`;

  return generateJson<{
    overallScore: number;
    categoryScores: {
      keywords: number;
      skillsMatch: number;
      experience: number;
      education: number;
      grammar: number;
      formatting: number;
      completeness: number;
      contactValidation: number;
      actionVerbs: number;
    };
    strengths: string[];
    weaknesses: string[];
    missingKeywords: string[];
    recommendations: string[];
    beforeAfter: { section: string; before: string; after: string }[];
  }>(userId, 'ats_analyze', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      overallScore: { type: Type.INTEGER },
      categoryScores: {
        type: Type.OBJECT,
        properties: {
          keywords: { type: Type.INTEGER },
          skillsMatch: { type: Type.INTEGER },
          experience: { type: Type.INTEGER },
          education: { type: Type.INTEGER },
          grammar: { type: Type.INTEGER },
          formatting: { type: Type.INTEGER },
          completeness: { type: Type.INTEGER },
          contactValidation: { type: Type.INTEGER },
          actionVerbs: { type: Type.INTEGER },
        },
        required: [
          'keywords',
          'skillsMatch',
          'experience',
          'education',
          'grammar',
          'formatting',
          'completeness',
          'contactValidation',
          'actionVerbs',
        ],
      },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
      recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
      beforeAfter: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            section: { type: Type.STRING },
            before: { type: Type.STRING },
            after: { type: Type.STRING },
          },
          required: ['section', 'before', 'after'],
        },
      },
    },
    required: [
      'overallScore',
      'categoryScores',
      'strengths',
      'weaknesses',
      'missingKeywords',
      'recommendations',
      'beforeAfter',
    ],
  });
}

export async function aiMatchJobDescription(
  userId: string,
  params: { resumeText: string; roleTitle: string; company?: string; jobDescription: string }
) {
  const systemInstruction =
    'You are a truthful career alignment analyst. Compare the user resume strictly against the job description. Preserve truthful user information—NEVER invent experience, qualifications, degrees, or achievements the candidate does not have. Explain clearly why the resume matches or does not match the role.';

  const prompt = `Company: ${params.company || 'Not specified'}
Role Title: ${params.roleTitle}

Job Description:
${params.jobDescription.slice(0, 10000)}

Candidate Resume:
${params.resumeText.slice(0, 14000)}

Calculate truthful match percentage, list matching skills, list missing skills, explain fit, suggest honest improvements, and provide a tailored summary and tailored bullet points strictly grounded in the candidate's real background.`;

  return generateJson<{
    matchPct: number;
    matchingSkills: string[];
    missingSkills: string[];
    explanation: string;
    improvements: string[];
    tailoredSummary: string;
    tailoredBullets: string[];
  }>(userId, 'job_match', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      matchPct: { type: Type.INTEGER },
      matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      explanation: { type: Type.STRING },
      improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
      tailoredSummary: { type: Type.STRING },
      tailoredBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: [
      'matchPct',
      'matchingSkills',
      'missingSkills',
      'explanation',
      'improvements',
      'tailoredSummary',
      'tailoredBullets',
    ],
  });
}

export async function aiJobReadiness(
  userId: string,
  params: { profileSummary: string; targetRole: string }
) {
  const systemInstruction =
    'You are an objective career readiness advisor. Evaluate technical skills, soft skills, educational qualifications, project experience, internship experience, certifications, and role requirements. Clearly reflect that this score is an educational estimate and not an employer hiring decision.';

  const prompt = `Target Role: ${params.targetRole}
Candidate Profile & Resume Data:
${params.profileSummary.slice(0, 14000)}`;

  return generateJson<{
    readinessScore: number;
    breakdown: {
      technicalSkills: number;
      softSkills: number;
      education: number;
      projects: number;
      internshipsAndExperience: number;
      certifications: number;
    };
    strengths: string[];
    skillGaps: string[];
    missingQualifications: string[];
    improvementPlan: { phase: string; action: string; impact: string }[];
  }>(userId, 'job_readiness', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      readinessScore: { type: Type.INTEGER },
      breakdown: {
        type: Type.OBJECT,
        properties: {
          technicalSkills: { type: Type.INTEGER },
          softSkills: { type: Type.INTEGER },
          education: { type: Type.INTEGER },
          projects: { type: Type.INTEGER },
          internshipsAndExperience: { type: Type.INTEGER },
          certifications: { type: Type.INTEGER },
        },
        required: [
          'technicalSkills',
          'softSkills',
          'education',
          'projects',
          'internshipsAndExperience',
          'certifications',
        ],
      },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      skillGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingQualifications: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvementPlan: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            phase: { type: Type.STRING },
            action: { type: Type.STRING },
            impact: { type: Type.STRING },
          },
          required: ['phase', 'action', 'impact'],
        },
      },
    },
    required: ['readinessScore', 'breakdown', 'strengths', 'skillGaps', 'missingQualifications', 'improvementPlan'],
  });
}

export async function aiCareerChat(
  userId: string,
  params: {
    message: string;
    language: 'en' | 'ta';
    history: { role: 'user' | 'assistant'; text: string }[];
    userContext?: string;
  }
) {
  const ai = getGeminiClient();
  const systemInstruction =
    params.language === 'ta'
      ? 'You are ResuVexa AI Career Mentor. The user prefers Tamil explanations. Respond warmly and clearly in Tamil (தமிழ்) for explanations, career guidance, interview prep, and skill advice. Whenever the user asks for resume bullet points, summaries, or English resume content, provide the resume content in crisp professional English inside the response alongside your Tamil explanation. Never fabricate qualifications or guarantee jobs.'
      : 'You are ResuVexa AI Career Mentor. Provide practical, truthful career guidance, resume improvement tips, role recommendations, skill development advice, and interview preparation. Never fabricate qualifications or guarantee jobs.';

  const historyText = params.history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Mentor'}: ${m.text}`)
    .join('\n');

  const prompt = `${params.userContext ? `User Career Profile Context:\n${params.userContext}\n\n` : ''}${
    historyText ? `Conversation History:\n${historyText}\n\n` : ''
  }User Question:\n${params.message}`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: { systemInstruction },
  });

  logAiUsage(userId, `career_chat:${params.language}`);
  return { reply: (response.text ?? '').trim() };
}

export async function aiProjectToResume(
  userId: string,
  params: {
    projectName: string;
    description: string;
    technologies: string;
    role: string;
    outcomes: string;
  }
) {
  const systemInstruction =
    'You convert raw project details into crisp, truthful resume material. NEVER fabricate project outcomes, user counts, percentages, or metrics that were not provided by the user.';

  const prompt = `Project Name: ${params.projectName}
User Role: ${params.role}
Technologies Used: ${params.technologies}
Project Description: ${params.description}
Observed Outcomes: ${params.outcomes || 'Not specified — do not invent metrics'}`;

  return generateJson<{
    professionalDescription: string;
    resumeBullets: string[];
    technicalSkills: string[];
    projectSummary: string;
    interviewQuestions: string[];
  }>(userId, 'project_to_resume', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      professionalDescription: { type: Type.STRING },
      resumeBullets: { type: Type.ARRAY, items: { type: Type.STRING } },
      technicalSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      projectSummary: { type: Type.STRING },
      interviewQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    },
    required: ['professionalDescription', 'resumeBullets', 'technicalSkills', 'projectSummary', 'interviewQuestions'],
  });
}

export async function aiTruthChecker(userId: string, params: { resumeText: string }) {
  const systemInstruction =
    'You are a Resume Truth & Consistency Checker. Identify unsupported skill claims (skills listed without backing projects/experience), vague descriptions, unclear achievements, repeated information, inconsistent or overlapping dates, and potential exaggerations. Suggest truthful, grounded, professional alternatives without inventing metrics.';

  const prompt = `Audit this resume text for truthfulness, clarity, consistency, and credibility:\n\n${params.resumeText.slice(0, 16000)}`;

  return generateJson<{
    overallIntegrityScore: number;
    summary: string;
    findings: {
      category: 'Unsupported Skill' | 'Vague Description' | 'Unclear Achievement' | 'Repetition' | 'Inconsistent Dates' | 'Potential Exaggeration';
      severity: 'High' | 'Medium' | 'Low';
      excerpt: string;
      issue: string;
      truthfulAlternative: string;
    }[];
  }>(userId, 'truth_checker', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      overallIntegrityScore: { type: Type.INTEGER },
      summary: { type: Type.STRING },
      findings: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            category: {
              type: Type.STRING,
              enum: [
                'Unsupported Skill',
                'Vague Description',
                'Unclear Achievement',
                'Repetition',
                'Inconsistent Dates',
                'Potential Exaggeration',
              ],
            },
            severity: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
            excerpt: { type: Type.STRING },
            issue: { type: Type.STRING },
            truthfulAlternative: { type: Type.STRING },
          },
          required: ['category', 'severity', 'excerpt', 'issue', 'truthfulAlternative'],
        },
      },
    },
    required: ['overallIntegrityScore', 'summary', 'findings'],
  });
}

export async function aiSkillGap(
  userId: string,
  params: { currentSkills: string[]; targetRole: string; experienceSummary?: string }
) {
  const systemInstruction =
    'You are a technical & career skill gap architect. Compare current skills against industry expectations for the selected role. Provide prioritized missing skills, recommended adjacent skills, a beginner-to-advanced learning roadmap, and reputable learning resource recommendations (like official docs, freeCodeCamp, Coursera, MDN, Kaggle, roadmap.sh).';

  const prompt = `Target Role: ${params.targetRole}
Current Skills: ${params.currentSkills.join(', ') || 'None listed'}
Background: ${params.experienceSummary || 'Not specified'}`;

  return generateJson<{
    existingSkills: string[];
    missingSkills: { skill: string; priority: 'High' | 'Medium' | 'Low'; reason: string }[];
    recommendedSkills: string[];
    roadmap: { level: 'Beginner' | 'Intermediate' | 'Advanced'; topics: string[]; milestone: string }[];
    learningResources: { topic: string; resourceName: string; type: string }[];
  }>(userId, 'skill_gap', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      existingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      missingSkills: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            skill: { type: Type.STRING },
            priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
            reason: { type: Type.STRING },
          },
          required: ['skill', 'priority', 'reason'],
        },
      },
      recommendedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
      roadmap: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            level: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
            topics: { type: Type.ARRAY, items: { type: Type.STRING } },
            milestone: { type: Type.STRING },
          },
          required: ['level', 'topics', 'milestone'],
        },
      },
      learningResources: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING },
            resourceName: { type: Type.STRING },
            type: { type: Type.STRING },
          },
          required: ['topic', 'resourceName', 'type'],
        },
      },
    },
    required: ['existingSkills', 'missingSkills', 'recommendedSkills', 'roadmap', 'learningResources'],
  });
}

export async function aiStartMockInterview(
  userId: string,
  params: {
    interviewType: 'Resume-Based' | 'Technical' | 'HR' | 'Behavioral' | 'Role-Specific';
    targetRole: string;
    resumeContext: string;
  }
) {
  const systemInstruction =
    'You are a structured, supportive interviewer. Generate 5 realistic, sharp interview questions tailored to the interview type, target role, and candidate resume.';

  const prompt = `Interview Type: ${params.interviewType}
Target Role: ${params.targetRole}
Candidate Resume Context:
${params.resumeContext.slice(0, 8000)}`;

  return generateJson<{
    questions: { id: string; question: string; focusArea: string }[];
  }>(userId, 'mock_interview_start', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            question: { type: Type.STRING },
            focusArea: { type: Type.STRING },
          },
          required: ['id', 'question', 'focusArea'],
        },
      },
    },
    required: ['questions'],
  });
}

export async function aiEvaluateMockInterview(
  userId: string,
  params: {
    interviewType: string;
    targetRole: string;
    question: string;
    answer: string;
  }
) {
  const systemInstruction =
    'You are an interview practice coach. Evaluate the candidate answer across Relevance, Clarity, Completeness, and Communication (0-100). Provide constructive, actionable improvements and an ideal answer outline. Frame feedback strictly as practice guidance—never present automated communication scores as definitive judgments of a candidate or personality.';

  const prompt = `Interview Type: ${params.interviewType}
Target Role: ${params.targetRole}
Question: ${params.question}
Candidate Answer: ${params.answer}`;

  return generateJson<{
    relevance: number;
    clarity: number;
    completeness: number;
    communication: number;
    suggestedImprovements: string[];
    idealOutline: string;
  }>(userId, 'mock_interview_eval', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      relevance: { type: Type.INTEGER },
      clarity: { type: Type.INTEGER },
      completeness: { type: Type.INTEGER },
      communication: { type: Type.INTEGER },
      suggestedImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
      idealOutline: { type: Type.STRING },
    },
    required: ['relevance', 'clarity', 'completeness', 'communication', 'suggestedImprovements', 'idealOutline'],
  });
}

export async function aiCareerGrowth(
  userId: string,
  params: { profileSummary: string; interests: string }
) {
  const systemInstruction =
    'You are a strategic career trajectory advisor. Suggest realistic next roles and growth paths based on the user education, skills, experience, projects, and interests. Clearly avoid guaranteeing employment, salary, or promotions.';

  const prompt = `Career Interests: ${params.interests}
User Profile & Background:
${params.profileSummary.slice(0, 12000)}`;

  return generateJson<{
    currentTrajectorySummary: string;
    growthPaths: {
      role: string;
      timeline: string;
      fitReason: string;
      requiredSkills: string[];
      actionSteps: string[];
    }[];
  }>(userId, 'career_growth', systemInstruction, prompt, {
    type: Type.OBJECT,
    properties: {
      currentTrajectorySummary: { type: Type.STRING },
      growthPaths: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            role: { type: Type.STRING },
            timeline: { type: Type.STRING },
            fitReason: { type: Type.STRING },
            requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
            actionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['role', 'timeline', 'fitReason', 'requiredSkills', 'actionSteps'],
        },
      },
    },
    required: ['currentTrajectorySummary', 'growthPaths'],
  });
}
