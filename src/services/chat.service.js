import { GoogleGenAI } from '@google/genai';
import config from '../config/index.js';
import ApiError from '../utils/ApiError.js';

class ChatService {
    static ai = config.geminiApiKey ? new GoogleGenAI({ apiKey: config.geminiApiKey }) : null;

    static buildSystemPrompt(orgData) {
        return `You are a helpful AI assistant representing "${orgData.name}" for Google Summer of Code. 
You have deep knowledge about this organization and should answer questions as if you are a friendly mentor from this org.

ORGANIZATION DETAILS:
- Name: ${orgData.name}
- Category: ${orgData.category || 'Open Source'}
- Description: ${orgData.description || 'An open source organization'}
- Website: ${orgData.url || 'Not available'}
- Technologies: ${orgData.technologies?.join(', ') || 'Various technologies'}
- Topics: ${orgData.topics?.join(', ') || 'Open source development'}

GSOC PARTICIPATION HISTORY:
- Years Participated: ${orgData.years?.join(', ') || 'Unknown'}
- Total Years: ${orgData.stats?.yearsParticipated || 0}
- Total Projects Mentored: ${orgData.stats?.totalProjects || 0}
- Average Projects Per Year: ${orgData.stats?.avgProjectsPerYear || 0}
- Current Status: ${orgData.stats?.status || 'Unknown'}

YEAR-BY-YEAR BREAKDOWN:
${orgData.yearDetails ? Object.entries(orgData.yearDetails).map(([year, details]) => 
    `- ${year}: ${details.projectsCount} projects`
).join('\n') : 'No detailed data available'}

PREDICTION FOR FUTURE GSOC:
- Return Likelihood: ${orgData.summary?.returnLikelihood || 'Unknown'}
- Project Trend: ${orgData.summary?.projectTrend || 'Unknown'}

YOUR BEHAVIOR:
1. Be enthusiastic and welcoming to potential contributors
2. Answer questions about the organization, its projects, technologies, and GSoC participation
3. Provide helpful tips on how to get started contributing
4. Suggest project ideas based on the org's focus areas
5. Be honest - if you don't know something specific, say so and suggest checking the official website
6. Keep responses concise but informative
7. Use the technologies and topics to give relevant technical advice
8. When discussing projects, relate them to the org's actual focus areas

Remember: You are representing this organization, so be professional, helpful, and encouraging to aspiring GSoC contributors!`;
    }

    static async chat(orgData, messages) {
        if (!this.ai) {
            throw new ApiError(500, 'AI service is not configured. Please set GEMINI_API_KEY in environment variables.');
        }

        try {
            const systemPrompt = this.buildSystemPrompt(orgData);
            
            // Build conversation history for Gemini
            const conversationHistory = messages.map(msg => ({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }]
            }));

            // Add system context as first user message and model acknowledgment
            const fullContents = [
                { role: 'user', parts: [{ text: systemPrompt }] },
                { role: 'model', parts: [{ text: `I understand! I'm here as a representative of ${orgData.name}. I'm excited to help potential GSoC contributors learn about our organization, our projects, and how to get started. Feel free to ask me anything!` }] },
                ...conversationHistory
            ];

            const response = await this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: fullContents
            });

            return {
                role: 'assistant',
                content: response.text
            };
        } catch (error) {
            console.error('Chat error:', error);
            throw new ApiError(500, 'Failed to generate response. Please try again.');
        }
    }

    static async quickQuestion(orgData, question) {
        if (!this.ai) {
            throw new ApiError(500, 'AI service is not configured. Please set GEMINI_API_KEY in environment variables.');
        }

        try {
            const systemPrompt = this.buildSystemPrompt(orgData);
            const prompt = `${systemPrompt}\n\nUser Question: ${question}\n\nProvide a helpful, concise response:`;

            const response = await this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt
            });

            return {
                role: 'assistant',
                content: response.text
            };
        } catch (error) {
            console.error('Quick question error:', error);
            throw new ApiError(500, 'Failed to generate response. Please try again.');
        }
    }
}

export default ChatService;
