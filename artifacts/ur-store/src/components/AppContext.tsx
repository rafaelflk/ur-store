import React, { createContext, useContext, useEffect } from "react";
import { useAuth, AuthUser } from "@workspace/replit-auth-web";
import { useGetActiveStore, useListMyStores, getListMyStoresQueryKey, getGetActiveStoreQueryKey, ActiveStoreEnvelope, StoreMembership } from "@workspace/api-client-react";
import { useLocation } from "wouter";

interface AppContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
  activeStore: ActiveStoreEnvelope["store"] | null;
  activeRole: ActiveStoreEnvelope["role"] | null;
  myStores: StoreMembership[];
  isLoadingStore: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading: isAuthLoading, isAuthenticated, login, logout } = useAuth();
  const [location, setLocation] = useLocation();

  const { data: activeStoreEnvelope, isLoading: isActiveStoreLoading } = useGetActiveStore({
    query: {
      enabled: isAuthenticated,
      queryKey: getGetActiveStoreQueryKey(),
    }
  });

  const { data: myStores, isLoading: isMyStoresLoading } = useListMyStores({
    query: {
      enabled: isAuthenticated,
      queryKey: getListMyStoresQueryKey(),
    }
  });

  const isLoading = isAuthLoading;
  const isLoadingStore = isActiveStoreLoading || isMyStoresLoading;

  // Navigation logic
  useEffect(() => {
    if (isLoading || isLoadingStore) return;

    if (!isAuthenticated) {
      if (location !== "/") {
        setLocation("/");
      }
      return;
    }

    // Authenticated, check store
    if (myStores && myStores.length === 0) {
      if (location !== "/onboarding") {
        setLocation("/onboarding");
      }
    } else if (activeStoreEnvelope && !activeStoreEnvelope.store) {
      // Has stores but no active one set, should probably happen rarely or we set one.
      // If we are at onboarding, stay there. Otherwise, maybe go to onboarding to choose?
      // Actually we will auto-redirect in AppShell if needed, or onboarding handles it.
    }
  }, [isLoading, isLoadingStore, isAuthenticated, myStores, activeStoreEnvelope, location, setLocation]);

  return (
    <AppContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        activeStore: activeStoreEnvelope?.store || null,
        activeRole: activeStoreEnvelope?.role || null,
        myStores: myStores || [],
        isLoadingStore,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within AppProvider");
  return ctx;
};
