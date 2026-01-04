import axios from 'axios';
import config from '../config/index.js';
import CacheHelper from '../helpers/cache.helper.js';
import ApiError from '../utils/ApiError.js';

class GithubService {
    static getHeaders() {
        const headers = {
            'Accept': 'application/vnd.github.v3+json'
        };
        if (config.githubToken) {
            headers['Authorization'] = `token ${config.githubToken}`;
        }
        return headers;
    }

    static async getOrganizationData(orgName) {
        const cacheKey = `github_org_${orgName}`;
        const cached = CacheHelper.get(cacheKey);
        
        if (cached) {
            return cached;
        }

        try {
            const [orgResponse, reposResponse] = await Promise.all([
                axios.get(`${config.githubApiUrl}/orgs/${orgName}`, {
                    headers: this.getHeaders()
                }),
                axios.get(`${config.githubApiUrl}/orgs/${orgName}/repos?per_page=100&sort=updated`, {
                    headers: this.getHeaders()
                })
            ]);

            const data = {
                organization: {
                    name: orgResponse.data.name,
                    login: orgResponse.data.login,
                    description: orgResponse.data.description,
                    publicRepos: orgResponse.data.public_repos,
                    followers: orgResponse.data.followers,
                    createdAt: orgResponse.data.created_at,
                    updatedAt: orgResponse.data.updated_at,
                    avatarUrl: orgResponse.data.avatar_url,
                    blog: orgResponse.data.blog,
                    email: orgResponse.data.email
                },
                repositories: reposResponse.data.map(repo => ({
                    name: repo.name,
                    fullName: repo.full_name,
                    description: repo.description,
                    stars: repo.stargazers_count,
                    forks: repo.forks_count,
                    openIssues: repo.open_issues_count,
                    watchers: repo.watchers_count,
                    language: repo.language,
                    updatedAt: repo.updated_at,
                    pushedAt: repo.pushed_at,
                    archived: repo.archived,
                    topics: repo.topics
                })),
                stats: await this.calculateOrgStats(reposResponse.data)
            };

            CacheHelper.set(cacheKey, data);
            return data;
        } catch (error) {
            if (error.response?.status === 404) {
                throw new ApiError(404, `GitHub organization '${orgName}' not found`);
            }
            if (error.response?.status === 403) {
                throw new ApiError(403, 'GitHub API rate limit exceeded');
            }
            throw new ApiError(500, 'Failed to fetch GitHub data');
        }
    }

    static async calculateOrgStats(repos) {
        const activeRepos = repos.filter(r => !r.archived);
        const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
        const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);
        const totalOpenIssues = repos.reduce((sum, r) => sum + r.open_issues_count, 0);
        
        const recentlyUpdated = repos.filter(r => {
            const lastUpdate = new Date(r.pushed_at);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return lastUpdate > thirtyDaysAgo;
        }).length;

        const languages = {};
        repos.forEach(repo => {
            if (repo.language) {
                languages[repo.language] = (languages[repo.language] || 0) + 1;
            }
        });

        return {
            totalRepos: repos.length,
            activeRepos: activeRepos.length,
            archivedRepos: repos.length - activeRepos.length,
            totalStars,
            totalForks,
            totalOpenIssues,
            recentlyUpdatedRepos: recentlyUpdated,
            activityRate: repos.length > 0 ? (recentlyUpdated / repos.length * 100).toFixed(2) : 0,
            languages: Object.entries(languages)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .reduce((obj, [k, v]) => ({ ...obj, [k]: v }), {})
        };
    }

    static async getRepoActivity(owner, repo) {
        const cacheKey = `github_repo_activity_${owner}_${repo}`;
        const cached = CacheHelper.get(cacheKey);
        
        if (cached) {
            return cached;
        }

        try {
            const [commitsResponse, contributorsResponse] = await Promise.all([
                axios.get(`${config.githubApiUrl}/repos/${owner}/${repo}/commits?per_page=100`, {
                    headers: this.getHeaders()
                }),
                axios.get(`${config.githubApiUrl}/repos/${owner}/${repo}/contributors?per_page=100`, {
                    headers: this.getHeaders()
                })
            ]);

            const data = {
                recentCommits: commitsResponse.data.length,
                contributors: contributorsResponse.data.length,
                topContributors: contributorsResponse.data.slice(0, 10).map(c => ({
                    login: c.login,
                    contributions: c.contributions,
                    avatarUrl: c.avatar_url
                }))
            };

            CacheHelper.set(cacheKey, data);
            return data;
        } catch (error) {
            throw new ApiError(500, 'Failed to fetch repository activity');
        }
    }
}

export default GithubService;
