import axios from 'axios';
import config from '../config/index.js';
import CacheHelper from '../helpers/cache.helper.js';
import { SORT_OPTIONS } from '../config/constants.js';
import ApiError from '../utils/ApiError.js';

class OrganizationService {
    static async fetchAllOrganizations() {
        const cacheKey = 'all_organizations';
        const cached = CacheHelper.get(cacheKey);
        
        if (cached) {
            return cached;
        }

        try {
            const response = await axios.get(config.gsocApiUrl);
            const edges = response.data?.result?.data?.allOrganization?.edges || [];
            
            const processedOrgs = edges.map(edge => {
                const org = edge.node;
                const years = [];
                const yearDetails = {};
                
                if (org.years) {
                    Object.keys(org.years).forEach(key => {
                        if (org.years[key] !== null) {
                            const year = key.replace('_', '');
                            years.push(year);
                            yearDetails[year] = {
                                projectsCount: org.years[key].num_projects,
                                projectsUrl: org.years[key].projects_url
                            };
                        }
                    });
                }

                const sortedYears = years.sort((a, b) => b - a);
                const yearsParticipated = years.length;
                const hasRecent = years.includes('2025') || years.includes('2024');
                const isConsistent = yearsParticipated >= 3;
                const recentYears = sortedYears.slice(0, 3);
                const totalProjects = Object.values(yearDetails).reduce((sum, y) => sum + (y.projectsCount || 0), 0);
                const avgProjects = yearsParticipated > 0 ? (totalProjects / yearsParticipated).toFixed(1) : 0;
                
                const summary = this.generateOrgSummary({
                    name: org.name,
                    description: org.description,
                    category: org.category,
                    technologies: org.technologies || [],
                    topics: org.topics || [],
                    years: sortedYears,
                    yearsParticipated,
                    hasRecent,
                    isConsistent,
                    recentYears,
                    totalProjects,
                    avgProjects,
                    yearDetails
                });
                
                return {
                    name: org.name,
                    description: org.description,
                    url: org.url,
                    logo: org.image_url,
                    category: org.category,
                    technologies: org.technologies || [],
                    topics: org.topics || [],
                    years: sortedYears,
                    yearDetails,
                    stats: {
                        yearsParticipated,
                        isActive: hasRecent,
                        isConsistent,
                        totalProjects,
                        avgProjectsPerYear: avgProjects,
                        status: hasRecent && isConsistent ? 'Highly Active' : 
                                hasRecent ? 'Active' : 
                                isConsistent ? 'Established but Inactive' : 'Low Activity'
                    },
                    summary
                };
            });

            // Sort by return likelihood score (highest first)
            processedOrgs.sort((a, b) => {
                const scoreA = a.summary?.returnLikelihoodScore || 0;
                const scoreB = b.summary?.returnLikelihoodScore || 0;
                return scoreB - scoreA;
            });

            CacheHelper.set(cacheKey, processedOrgs);
            return processedOrgs;
        } catch (error) {
            throw new ApiError(500, 'Failed to fetch organizations from GSoC API');
        }
    }

    static async getSortedOrganizations(sortBy = SORT_OPTIONS.SCORE, order = 'desc') {
        const organizations = await this.fetchAllOrganizations();
        
        const sorted = [...organizations].sort((a, b) => {
            let comparison = 0;
            
            switch (sortBy) {
                case SORT_OPTIONS.NAME:
                    comparison = a.name.localeCompare(b.name);
                    break;
                case SORT_OPTIONS.YEARS:
                    comparison = (b.years?.length || 0) - (a.years?.length || 0);
                    break;
                default:
                    comparison = (b.years?.length || 0) - (a.years?.length || 0);
            }
            
            return order === 'asc' ? -comparison : comparison;
        });

        return sorted;
    }

    static async getFilteredOrganizations(filters) {
        const organizations = await this.fetchAllOrganizations();
        
        return organizations.filter(org => {
            // Filter: participated in ALL selected years
            if (filters.years) {
                const requiredYears = filters.years.split(',');
                const hasAllYears = requiredYears.every(year => org.years?.includes(year));
                if (!hasAllYears) return false;
            }
            
            // Filter: new orgs that ONLY participated in the selected years (no earlier history)
            if (filters.newOrgYears) {
                const allowedYears = filters.newOrgYears.split(',');
                // Check if org ONLY has years from the allowed list
                const hasOnlyAllowedYears = org.years?.every(year => allowedYears.includes(year));
                // Also check that org has at least one of the allowed years
                const hasAtLeastOneAllowed = org.years?.some(year => allowedYears.includes(year));
                if (!hasOnlyAllowedYears || !hasAtLeastOneAllowed) return false;
            }
            
            if (filters.year && !org.years?.includes(filters.year)) {
                return false;
            }
            if (filters.category && !org.category?.toLowerCase().includes(filters.category.toLowerCase())) {
                return false;
            }
            if (filters.technology && !org.technologies?.some(t => 
                t.toLowerCase().includes(filters.technology.toLowerCase())
            )) {
                return false;
            }
            if (filters.topic && !org.topics?.some(t => 
                t.toLowerCase().includes(filters.topic.toLowerCase())
            )) {
                return false;
            }
            return true;
        });
    }

    static async getOrganizationByName(name) {
        const organizations = await this.fetchAllOrganizations();
        const org = organizations.find(o => 
            o.name.toLowerCase() === name.toLowerCase() ||
            o.slug?.toLowerCase() === name.toLowerCase()
        );
        
        if (!org) {
            throw new ApiError(404, `Organization '${name}' not found`);
        }
        
        return org;
    }

    static generateOrgSummary(data) {
        const { name, description, category, technologies, topics, years, yearsParticipated, 
                hasRecent, isConsistent, totalProjects, avgProjects, yearDetails } = data;
        
        const techList = technologies.slice(0, 5).join(', ');
        const topicList = topics.slice(0, 3).join(', ');
        const firstYear = years[years.length - 1];
        const lastYear = years[0];
        
        let likelihood = '';
        let likelihoodScore = 0;
        
        if (years.includes('2025')) {
            likelihood = 'Very High (95%+)';
            likelihoodScore = 95;
        } else if (years.includes('2024') && isConsistent) {
            likelihood = 'High (80-90%)';
            likelihoodScore = 85;
        } else if (years.includes('2024')) {
            likelihood = 'Moderate-High (65-75%)';
            likelihoodScore = 70;
        } else if (isConsistent && years.includes('2023')) {
            likelihood = 'Moderate (50-60%)';
            likelihoodScore = 55;
        } else if (isConsistent) {
            likelihood = 'Low-Moderate (30-40%)';
            likelihoodScore = 35;
        } else {
            likelihood = 'Low (10-20%)';
            likelihoodScore = 15;
        }

        const recentProjectCount = yearDetails[lastYear]?.projectsCount || 0;
        const projectTrend = this.calculateProjectTrend(yearDetails, years);
        
        let aboutParagraph = `${name} is a ${category.toLowerCase()} organization that focuses on ${description?.toLowerCase() || 'open source development'}. `;
        
        if (techList) {
            aboutParagraph += `Their tech stack primarily includes ${techList}, making them ideal for developers experienced in these technologies. `;
        }
        
        if (topicList) {
            aboutParagraph += `The organization works on projects related to ${topicList}. `;
        }

        let historyParagraph = '';
        if (yearsParticipated === 1) {
            historyParagraph = `They participated in GSoC for the first time in ${firstYear}, completing ${totalProjects} project(s). As a newcomer, their future participation depends on their initial experience. `;
        } else {
            historyParagraph = `With ${yearsParticipated} years of GSoC participation from ${firstYear} to ${lastYear}, they have mentored a total of ${totalProjects} projects (averaging ${avgProjects} projects per year). `;
        }
        
        if (projectTrend === 'increasing') {
            historyParagraph += `Their project count has been increasing, indicating growing engagement and mentor availability. `;
        } else if (projectTrend === 'decreasing') {
            historyParagraph += `Their project count has been declining recently, which may indicate reduced capacity or changing priorities. `;
        } else if (projectTrend === 'stable') {
            historyParagraph += `They maintain a stable number of projects each year, showing consistent commitment to GSoC. `;
        }

        let predictionParagraph = `Based on their ${isConsistent ? 'consistent' : 'limited'} participation history and ${hasRecent ? 'recent activity' : 'absence in recent years'}, `;
        predictionParagraph += `the likelihood of ${name} returning for GSoC 2026 is ${likelihood}. `;
        
        if (likelihoodScore >= 80) {
            predictionParagraph += `This organization is an excellent choice for contributors looking for a reliable, well-established mentoring organization with a proven track record.`;
        } else if (likelihoodScore >= 50) {
            predictionParagraph += `Consider reaching out to their community early to gauge their GSoC plans and start contributing before the application period.`;
        } else {
            predictionParagraph += `It's recommended to have backup options and verify their participation status before investing significant time in contributions.`;
        }

        return {
            about: aboutParagraph.trim(),
            history: historyParagraph.trim(),
            prediction: predictionParagraph.trim(),
            fullSummary: `${aboutParagraph}${historyParagraph}${predictionParagraph}`.trim(),
            returnLikelihood: likelihood,
            returnLikelihoodScore: likelihoodScore,
            projectTrend
        };
    }

    static calculateProjectTrend(yearDetails, years) {
        if (years.length < 2) return 'insufficient_data';
        
        const recentYears = years.slice(0, 3);
        const counts = recentYears.map(y => yearDetails[y]?.projectsCount || 0);
        
        if (counts.length < 2) return 'stable';
        
        const firstHalf = counts.slice(Math.floor(counts.length / 2));
        const secondHalf = counts.slice(0, Math.floor(counts.length / 2));
        
        const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
        
        if (secondAvg > firstAvg * 1.2) return 'increasing';
        if (secondAvg < firstAvg * 0.8) return 'decreasing';
        return 'stable';
    }

    static async getOrganizationStats() {
        const organizations = await this.fetchAllOrganizations();
        
        const stats = {
            totalOrganizations: organizations.length,
            yearDistribution: {},
            topCategories: {},
            topTechnologies: {},
            topTopics: {}
        };

        organizations.forEach(org => {
            org.years?.forEach(year => {
                stats.yearDistribution[year] = (stats.yearDistribution[year] || 0) + 1;
            });
            if (org.category) {
                stats.topCategories[org.category] = (stats.topCategories[org.category] || 0) + 1;
            }
            org.technologies?.forEach(tech => {
                stats.topTechnologies[tech] = (stats.topTechnologies[tech] || 0) + 1;
            });
            org.topics?.forEach(topic => {
                stats.topTopics[topic] = (stats.topTopics[topic] || 0) + 1;
            });
        });

        return stats;
    }
}

export default OrganizationService;
