import { GoogleGenAI } from '@google/genai';
import config from '../config/index.js';
import ApiError from '../utils/ApiError.js';
import CacheHelper from '../helpers/cache.helper.js';

class AIService {
    static ai = config.geminiApiKey ? new GoogleGenAI({ apiKey: config.geminiApiKey }) : null;

    static async analyzeOrganization(orgName, orgData) {
        if (!this.ai) {
            return this.getFallbackAnalysis(orgData);
        }

        const cacheKey = `ai_analysis_${orgName}`;
        const cached = CacheHelper.get(cacheKey);
        
        if (cached) {
            return cached;
        }

        try {
            const prompt = this.buildAnalysisPrompt(orgName, orgData);
            
            const response = await this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt
            });
            const text = response.text;

            const analysis = {
                orgName,
                analysis: text,
                generatedAt: new Date().toISOString()
            };

            CacheHelper.set(cacheKey, analysis);
            return analysis;
        } catch (error) {
            console.error('AI Analysis error:', error);
            return this.getFallbackAnalysis(orgData);
        }
    }

    static buildAnalysisPrompt(orgName, orgData) {
        return `
You are an expert in analyzing open source organizations for Google Summer of Code. Provide detailed, actionable insights.

Analyze the following GSoC organization for a potential contributor:

Organization: ${orgName}
Years Participated: ${orgData.years?.join(', ') || 'Unknown'}
Categories: ${orgData.categories?.join(', ') || 'Not specified'}
Technologies: ${orgData.technologies?.join(', ') || 'Not specified'}
Topics: ${orgData.topics?.join(', ') || 'Not specified'}
Description: ${orgData.description || 'No description available'}

GitHub Stats (if available):
- Total Repositories: ${orgData.githubStats?.totalRepos || 'Unknown'}
- Total Stars: ${orgData.githubStats?.totalStars || 'Unknown'}
- Active Repositories: ${orgData.githubStats?.activeRepos || 'Unknown'}
- Recent Activity Rate: ${orgData.githubStats?.activityRate || 'Unknown'}%

Please provide:
1. Overall assessment of the organization's activity and health
2. Likelihood of participating in upcoming GSoC
3. Best areas/projects for new contributors
4. Potential challenges for newcomers
5. Recommendations for getting started
`;
    }

    static getFallbackAnalysis(orgData) {
        const yearsCount = orgData.years?.length || 0;
        const isConsistent = yearsCount >= 3;
        const hasRecentYear = orgData.years?.includes('2024') || orgData.years?.includes('2023');

        return {
            analysis: {
                activityLevel: hasRecentYear ? 'Active' : 'Uncertain',
                consistency: isConsistent ? 'High' : 'Low',
                recommendation: isConsistent && hasRecentYear 
                    ? 'Good candidate for GSoC participation'
                    : 'May need further investigation',
                technologies: orgData.technologies || [],
                categories: orgData.categories || []
            },
            generatedAt: new Date().toISOString(),
            isFallback: true
        };
    }

    static async getRecommendations(userPreferences, organizations) {
        if (!this.ai) {
            return this.getFallbackRecommendations(userPreferences, organizations);
        }

        try {
            const prompt = `
You are a GSoC mentor helping students find the best organizations. Respond with valid JSON only.

Based on the following user preferences and list of GSoC organizations, recommend the top 5 best matches:

User Preferences:
- Preferred Technologies: ${userPreferences.technologies?.join(', ') || 'Any'}
- Preferred Categories: ${userPreferences.categories?.join(', ') || 'Any'}
- Experience Level: ${userPreferences.experienceLevel || 'Beginner'}
- Interest Areas: ${userPreferences.interests?.join(', ') || 'Any'}

Organizations (first 20):
${organizations.slice(0, 20).map(org => 
    `- ${org.name}: ${org.technologies?.slice(0, 5).join(', ')} | Categories: ${org.categories?.join(', ')}`
).join('\n')}

Provide a JSON response with top 5 recommendations including organization name and reason. Format:
{"recommendations": [{"name": "org name", "reason": "why this org matches"}]}
`;

            const response = await this.ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt
            });
            const text = response.text;
            
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            
            return this.getFallbackRecommendations(userPreferences, organizations);
        } catch (error) {
            console.error('AI Recommendations error:', error);
            return this.getFallbackRecommendations(userPreferences, organizations);
        }
    }

    static getFallbackRecommendations(userPreferences, organizations) {
        const scored = organizations.map(org => {
            let score = 0;
            
            if (userPreferences.technologies?.length) {
                const techMatch = org.technologies?.filter(t => 
                    userPreferences.technologies.some(pt => 
                        t.toLowerCase().includes(pt.toLowerCase())
                    )
                ).length || 0;
                score += techMatch * 10;
            }

            if (userPreferences.categories?.length) {
                const catMatch = org.categories?.filter(c => 
                    userPreferences.categories.some(pc => 
                        c.toLowerCase().includes(pc.toLowerCase())
                    )
                ).length || 0;
                score += catMatch * 5;
            }

            score += (org.years?.length || 0) * 2;

            return { ...org, matchScore: score };
        });

        return scored
            .sort((a, b) => b.matchScore - a.matchScore)
            .slice(0, 5)
            .map(org => ({
                name: org.name,
                matchScore: org.matchScore,
                technologies: org.technologies,
                categories: org.categories,
                years: org.years
            }));
    }
}

export default AIService;
