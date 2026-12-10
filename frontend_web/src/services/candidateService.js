import api from './api';

/**
 * Candidate discovery service (Stage 04) — consent-gated search.
 *
 *   GET /users/candidates/search/
 *
 * SECURITY: the backend only returns candidates who explicitly opted in to
 * employer discovery (`discovery_consent=true`), and the payload contains NO
 * contact details (email / phone / address / resume files). Employers connect
 * with candidates through job applications and in-app chat only.
 *
 * Filters: q (name/skill), city, skills (comma separated), experience_min,
 * experience_max, education, availability, salary_max, page, per_page.
 */
export const searchCandidates = async (params = {}) => {
  const { data } = await api.get('/users/candidates/search', { params });
  return data;
};

export default { searchCandidates };
