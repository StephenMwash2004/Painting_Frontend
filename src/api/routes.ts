/**
 * Centralized NestJS REST API Route Registry
 * Configured for VITE_API_URL (https://painting-management-system-3.onrender.com)
 */

export const API_BASE_URL: string = (
  (import.meta.env.VITE_API_URL as string | undefined) ||
  (import.meta.env.API_VITE_URL as string | undefined) ||
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  'https://painting-management-system-3.onrender.com'
).replace(/\/$/, '');

export const PROXY_BASE_PATH = '/backend';

export const API_ROUTES = {
  auth: {
    register: '/auth/signup',
    login: '/auth/signin',
    profile: '/auth/profile',
    logout: '/auth/logout',
  },
  users: {
    list: '/users',
    painters: '/painters',
    byId: (id: string) => `/users/${id}`,
    updateAvailability: (id: string) => `/painters/${id}/availability`,
  },
  customers: {
    list: '/customers',
    create: '/customers',
    me: '/customers/me',
    byId: (id: string) => `/customers/${id}`,
  },
  paintingJobs: {
    list: '/jobs',
    create: '/jobs',
    byId: (id: string) => `/jobs/${id}`,
    adminDecision: (id: string) => `/jobs/${id}/review-decision`,
    siteAssessment: (id: string) => `/jobs/${id}/site-assessment`,
    updateStatus: (id: string) => `/jobs/${id}/status`,
    uploadPhotos: (id: string) => `/jobs/${id}/photos`,
    verifyCompletion: (id: string) => `/jobs/${id}/verify`,
  },
  quotations: {
    list: '/quotations',
    create: '/quotations',
    byJob: (jobId: string) => `/quotations/job/${jobId}`,
    accept: (id: string) => `/quotations/${id}/accept`,
    reject: (id: string) => `/quotations/${id}/reject`,
  },
  painterAssignment: {
    list: '/job-assignments',
    assign: '/job-assignments',
    byJob: (jobId: string) => `/job-assignments/job/${jobId}`,
    myAssignments: '/job-assignments/my',
  },
  payments: {
    list: '/payments',
    create: '/payments',
    byJob: (jobId: string) => `/payments/job/${jobId}`,
  },
  reviews: {
    list: '/reviews',
    create: '/reviews',
    byJob: (jobId: string) => `/reviews/job/${jobId}`,
  },
} as const;
