import OrganizationService from './organization.service.js';
import GithubService from './github.service.js';
import { SCORE_WEIGHTS, ACTIVITY_THRESHOLDS } from '../config/constants.js';
import CacheHelper from '../helpers/cache.helper.js';

class ScoringService {
    static async calculateScore(orgData, githubData = null) {
        const scores = {
            yearsParticipated: this.calculateYearsScore(orgData.years),
            recentActivity: this.calculateActivityScore(orgData.years),
            githubStars: githubData ? this.calculateStarsScore(githubData.stats?.totalStars) : 50,
            contributorFriendliness: githubData ? this.calculateContributorScore(githubData) : 50,
            projectHealth: githubData ? this.calculateHealthScore(githubData) : 50
        };

        const weightedScore = 
            scores.yearsParticipated * SCORE_WEIGHTS.YEARS_PARTICIPATED +
            scores.recentActivity * SCORE_WEIGHTS.RECENT_ACTIVITY +
            scores.githubStars * SCORE_WEIGHTS.GITHUB_STARS +
            scores.contributorFriendliness * SCORE_WEIGHTS.CONTRIBUTOR_COUNT +
            scores.projectHealth * SCORE_WEIGHTS.PROJECT_HEALTH;

        return {
            totalScore: Math.round(weightedScore),
            breakdown: scores,
            weights: SCORE_WEIGHTS,
            recommendation: this.getScoreRecommendation(weightedScore)
        };
    }

    static calculateYearsScore(years) {
        if (!years || years.length === 0) return 0;
        
        const maxYears = 15;
        const score = Math.min(years.length / maxYears, 1) * 100;
        return Math.round(score);
    }

    static calculateActivityScore(years) {
        if (!years || years.length === 0) return 0;
        
        const currentYear = new Date().getFullYear();
        const recentYears = years.filter(y => parseInt(y) >= currentYear - 2);
        
        if (recentYears.length >= 2) return 100;
        if (recentYears.length === 1) return 70;
        
        const lastYear = Math.max(...years.map(y => parseInt(y)));
        const yearsSinceActive = currentYear - lastYear;
        
        if (yearsSinceActive <= 2) return 50;
        if (yearsSinceActive <= 4) return 30;
        return 10;
    }

    static calculateStarsScore(totalStars) {
        if (!totalStars) return 0;
        
        if (totalStars >= 50000) return 100;
        if (totalStars >= 20000) return 90;
        if (totalStars >= 10000) return 80;
        if (totalStars >= 5000) return 70;
        if (totalStars >= 1000) return 60;
        if (totalStars >= 500) return 50;
        if (totalStars >= 100) return 40;
        return 30;
    }

    static calculateContributorScore(githubData) {
        if (!githubData?.stats) return 50;
        
        const { totalOpenIssues, recentlyUpdatedRepos, totalRepos } = githubData.stats;
        
        let score = 50;
        
        if (totalOpenIssues > 50) score += 20;
        else if (totalOpenIssues > 20) score += 15;
        else if (totalOpenIssues > 10) score += 10;
        
        const activityRate = totalRepos > 0 ? (recentlyUpdatedRepos / totalRepos) * 100 : 0;
        if (activityRate > 50) score += 30;
        else if (activityRate > 30) score += 20;
        else if (activityRate > 10) score += 10;
        
        return Math.min(score, 100);
    }

    static calculateHealthScore(githubData) {
        if (!githubData?.stats) return 50;
        
        const { activeRepos, archivedRepos, activityRate } = githubData.stats;
        
        let score = 0;
        
        const activeRatio = activeRepos / (activeRepos + archivedRepos);
        score += activeRatio * 50;
        
        score += Math.min(parseFloat(activityRate) / 2, 50);
        
        return Math.round(score);
    }

    static getScoreRecommendation(score) {
        if (score >= 80) {
            return {
                level: 'Excellent',
                message: 'Highly recommended - Very active organization with strong community',
                color: 'green'
            };
        }
        if (score >= 60) {
            return {
                level: 'Good',
                message: 'Recommended - Active organization with good track record',
                color: 'blue'
            };
        }
        if (score >= 40) {
            return {
                level: 'Moderate',
                message: 'Consider carefully - Some activity but may need investigation',
                color: 'yellow'
            };
        }
        return {
            level: 'Low',
            message: 'Not recommended - Limited recent activity or participation',
            color: 'red'
        };
    }

    static async batchScoreOrganizations() {
        const cacheKey = 'batch_scored_orgs';
        const cached = CacheHelper.get(cacheKey);
        
        if (cached) {
            return cached;
        }

        const organizations = await OrganizationService.fetchAllOrganizations();
        
        const scoredOrgs = await Promise.all(
            organizations.map(async (org) => {
                let githubData = null;
                
                if (org.github) {
                    try {
                        const githubOrg = this.extractGithubOrg(org.github);
                        if (githubOrg) {
                            githubData = await GithubService.getOrganizationData(githubOrg);
                        }
                    } catch (error) {
                        console.log(`Could not fetch GitHub data for ${org.name}`);
                    }
                }
                
                const score = await this.calculateScore(org, githubData);
                
                return {
                    ...org,
                    score: score.totalScore,
                    scoreBreakdown: score.breakdown,
                    recommendation: score.recommendation
                };
            })
        );

        const sorted = scoredOrgs.sort((a, b) => b.score - a.score);
        
        CacheHelper.set(cacheKey, sorted, 1800);
        
        return sorted;
    }

    static extractGithubOrg(githubUrl) {
        if (!githubUrl) return null;
        
        const patterns = [
            /github\.com\/([^\/]+)/,
            /github\.com\/orgs\/([^\/]+)/
        ];
        
        for (const pattern of patterns) {
            const match = githubUrl.match(pattern);
            if (match) {
                return match[1];
            }
        }
        
        return null;
    }
}

export default ScoringService;
