import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AdminOverviewData,
  AlumniMember,
  AnnouncementItem,
  CampusBootstrapData,
  CampusLocation,
  ChatbotKnowledgeItem,
  CollegeInformation,
  Department,
  StaffMember,
} from '../../shared/types.ts';
import { apiRequest } from '../lib/api.ts';
import { useAuth } from './AuthContext.tsx';
import { useToast } from '../components/Toast.tsx';

interface CampusDataContextValue {
  data: CampusBootstrapData | null;
  adminOverview: AdminOverviewData | null;
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  refreshAdminOverview: () => Promise<void>;
  createStaff: (payload: Omit<StaffMember, 'id' | 'updatedAt'>) => Promise<void>;
  updateStaff: (id: string, payload: Omit<StaffMember, 'id' | 'updatedAt'>) => Promise<void>;
  deleteStaff: (id: string) => Promise<void>;
  createAlumni: (payload: Omit<AlumniMember, 'id' | 'updatedAt'>) => Promise<void>;
  updateAlumni: (id: string, payload: Omit<AlumniMember, 'id' | 'updatedAt'>) => Promise<void>;
  deleteAlumni: (id: string) => Promise<void>;
  createDepartment: (payload: Omit<Department, 'id' | 'updatedAt'>) => Promise<void>;
  updateDepartment: (id: string, payload: Omit<Department, 'id' | 'updatedAt'>) => Promise<void>;
  deleteDepartment: (id: string) => Promise<void>;
  createLocation: (payload: Omit<CampusLocation, 'id' | 'updatedAt'>) => Promise<void>;
  updateLocation: (id: string, payload: Omit<CampusLocation, 'id' | 'updatedAt'>) => Promise<void>;
  deleteLocation: (id: string) => Promise<void>;
  updateCollegeInfo: (payload: Omit<CollegeInformation, 'updatedAt'>) => Promise<void>;
  createAnnouncement: (payload: Omit<AnnouncementItem, 'id' | 'updatedAt'>) => Promise<void>;
  updateAnnouncement: (id: string, payload: Omit<AnnouncementItem, 'id' | 'updatedAt'>) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  createKnowledge: (payload: Omit<ChatbotKnowledgeItem, 'id' | 'updatedAt'>) => Promise<void>;
  updateKnowledge: (id: string, payload: Omit<ChatbotKnowledgeItem, 'id' | 'updatedAt'>) => Promise<void>;
  deleteKnowledge: (id: string) => Promise<void>;
  resetSampleData: () => Promise<void>;
}

const CampusDataContext = createContext<CampusDataContextValue | null>(null);

export function CampusDataProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<CampusBootstrapData | null>(null);
  const [adminOverview, setAdminOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async (): Promise<void> => {
    try {
      setError(null);
      const bootstrap = await apiRequest<CampusBootstrapData>('/api/bootstrap');
      setData(bootstrap);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load college information.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAdminOverview = useCallback(async (): Promise<void> => {
    if (!isAdmin) {
      setAdminOverview(null);
      return;
    }
    try {
      const overview = await apiRequest<AdminOverviewData>('/api/admin/overview');
      setAdminOverview(overview);
    } catch {
      setAdminOverview(null);
    }
  }, [isAdmin]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (isAdmin) {
      void refreshAdminOverview();
    } else {
      setAdminOverview(null);
    }
  }, [isAdmin, refreshAdminOverview]);

  const afterMutation = useCallback(
    async (message: string) => {
      await Promise.all([refreshData(), refreshAdminOverview()]);
      showToast(message, 'success');
    },
    [refreshData, refreshAdminOverview, showToast]
  );

  const createStaff = useCallback(
    async (payload: Omit<StaffMember, 'id' | 'updatedAt'>) => {
      await apiRequest('/api/staff', { method: 'POST', body: JSON.stringify(payload) });
      await afterMutation('Staff member added successfully.');
    },
    [afterMutation]
  );

  const updateStaff = useCallback(
    async (id: string, payload: Omit<StaffMember, 'id' | 'updatedAt'>) => {
      await apiRequest(`/api/staff/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      await afterMutation('Staff profile updated.');
    },
    [afterMutation]
  );

  const deleteStaff = useCallback(
    async (id: string) => {
      await apiRequest(`/api/staff/${id}`, { method: 'DELETE' });
      await afterMutation('Staff profile deleted.');
    },
    [afterMutation]
  );

  const createAlumni = useCallback(
    async (payload: Omit<AlumniMember, 'id' | 'updatedAt'>) => {
      await apiRequest('/api/alumni', { method: 'POST', body: JSON.stringify(payload) });
      await afterMutation('Alumni profile added.');
    },
    [afterMutation]
  );

  const updateAlumni = useCallback(
    async (id: string, payload: Omit<AlumniMember, 'id' | 'updatedAt'>) => {
      await apiRequest(`/api/alumni/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      await afterMutation('Alumni profile updated.');
    },
    [afterMutation]
  );

  const deleteAlumni = useCallback(
    async (id: string) => {
      await apiRequest(`/api/alumni/${id}`, { method: 'DELETE' });
      await afterMutation('Alumni profile deleted.');
    },
    [afterMutation]
  );

  const createDepartment = useCallback(
    async (payload: Omit<Department, 'id' | 'updatedAt'>) => {
      await apiRequest('/api/departments', { method: 'POST', body: JSON.stringify(payload) });
      await afterMutation('Department added.');
    },
    [afterMutation]
  );

  const updateDepartment = useCallback(
    async (id: string, payload: Omit<Department, 'id' | 'updatedAt'>) => {
      await apiRequest(`/api/departments/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      await afterMutation('Department updated.');
    },
    [afterMutation]
  );

  const deleteDepartment = useCallback(
    async (id: string) => {
      await apiRequest(`/api/departments/${id}`, { method: 'DELETE' });
      await afterMutation('Department removed.');
    },
    [afterMutation]
  );

  const createLocation = useCallback(
    async (payload: Omit<CampusLocation, 'id' | 'updatedAt'>) => {
      await apiRequest('/api/campus-locations', { method: 'POST', body: JSON.stringify(payload) });
      await afterMutation('Campus location added to map.');
    },
    [afterMutation]
  );

  const updateLocation = useCallback(
    async (id: string, payload: Omit<CampusLocation, 'id' | 'updatedAt'>) => {
      await apiRequest(`/api/campus-locations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await afterMutation('Campus location updated.');
    },
    [afterMutation]
  );

  const deleteLocation = useCallback(
    async (id: string) => {
      await apiRequest(`/api/campus-locations/${id}`, { method: 'DELETE' });
      await afterMutation('Campus location removed from map.');
    },
    [afterMutation]
  );

  const updateCollegeInfo = useCallback(
    async (payload: Omit<CollegeInformation, 'updatedAt'>) => {
      await apiRequest('/api/college-info', { method: 'PUT', body: JSON.stringify(payload) });
      await afterMutation('College information saved.');
    },
    [afterMutation]
  );

  const createAnnouncement = useCallback(
    async (payload: Omit<AnnouncementItem, 'id' | 'updatedAt'>) => {
      await apiRequest('/api/announcements', { method: 'POST', body: JSON.stringify(payload) });
      await afterMutation('Announcement published.');
    },
    [afterMutation]
  );

  const updateAnnouncement = useCallback(
    async (id: string, payload: Omit<AnnouncementItem, 'id' | 'updatedAt'>) => {
      await apiRequest(`/api/announcements/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await afterMutation('Announcement updated.');
    },
    [afterMutation]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      await apiRequest(`/api/announcements/${id}`, { method: 'DELETE' });
      await afterMutation('Announcement deleted.');
    },
    [afterMutation]
  );

  const createKnowledge = useCallback(
    async (payload: Omit<ChatbotKnowledgeItem, 'id' | 'updatedAt'>) => {
      await apiRequest('/api/chatbot-knowledge', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await afterMutation('Chatbot knowledge entry added.');
    },
    [afterMutation]
  );

  const updateKnowledge = useCallback(
    async (id: string, payload: Omit<ChatbotKnowledgeItem, 'id' | 'updatedAt'>) => {
      await apiRequest(`/api/chatbot-knowledge/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      await afterMutation('Chatbot knowledge entry updated.');
    },
    [afterMutation]
  );

  const deleteKnowledge = useCallback(
    async (id: string) => {
      await apiRequest(`/api/chatbot-knowledge/${id}`, { method: 'DELETE' });
      await afterMutation('Chatbot knowledge entry deleted.');
    },
    [afterMutation]
  );

  const resetSampleData = useCallback(async () => {
    const restored = await apiRequest<CampusBootstrapData>('/api/admin/reset-seed', {
      method: 'POST',
    });
    setData(restored);
    await refreshAdminOverview();
    showToast('Sample campus records restored.', 'info');
  }, [refreshAdminOverview, showToast]);

  return (
    <CampusDataContext.Provider
      value={{
        data,
        adminOverview,
        loading,
        error,
        refreshData,
        refreshAdminOverview,
        createStaff,
        updateStaff,
        deleteStaff,
        createAlumni,
        updateAlumni,
        deleteAlumni,
        createDepartment,
        updateDepartment,
        deleteDepartment,
        createLocation,
        updateLocation,
        deleteLocation,
        updateCollegeInfo,
        createAnnouncement,
        updateAnnouncement,
        deleteAnnouncement,
        createKnowledge,
        updateKnowledge,
        deleteKnowledge,
        resetSampleData,
      }}
    >
      {children}
    </CampusDataContext.Provider>
  );
}

export function useCampusData(): CampusDataContextValue {
  const ctx = useContext(CampusDataContext);
  if (!ctx) {
    throw new Error('useCampusData must be used within CampusDataProvider');
  }
  return ctx;
}
