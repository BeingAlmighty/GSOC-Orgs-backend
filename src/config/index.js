import dotenv from 'dotenv';

dotenv.config();

export default {
    port: process.env.PORT || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    githubToken: process.env.GITHUB_TOKEN,
    geminiApiKey: process.env.GEMINI_API_KEY,
    cacheTTL: parseInt(process.env.CACHE_TTL) || 3600,
    gsocApiUrl: 'https://www.gsocorganizations.dev/page-data/index/page-data.json',
    githubApiUrl: 'https://api.github.com'
};
