import api from './api';

/**
 * The consolidation ladder: what is due today, and one recitation result.
 * Days 1, 2, 4, 7 and 14 after a page is memorised, then it graduates into the
 * rolling revision.
 */
export const LADDER_DAYS = [1, 2, 4, 7, 14];

export const getDueConsolidations = async () => {
  const res = await api.get('/consolidations/due');
  return res.data?.items || [];
};

export const recordConsolidationResult = async (id, score) => {
  const res = await api.post(`/consolidations/${id}/result`, { score });
  return res.data;
};
