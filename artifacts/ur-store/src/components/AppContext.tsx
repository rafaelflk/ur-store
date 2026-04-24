import React, { createContext, useContext, useEffect } from "react";
import { useUser, useAuth, useClerk } from "@clerk/react";
import { useGetActiveStore, useListMyStores, getListMyStoresQueryKey, getGetActiveStoreQueryKey, ActiveStoreEnvelope, StoreMembership } from "@workspace/api-client-react";
import { useLocation } from "wouter";

type ClerkUser = ReturnType<typeof useUser>["user"];

interface AppContextType {
  user: ClerkUser;
  isLoading: boolean;
  isAuthenticated: boolean;
  logout: () => Promise<void>;
  activeStore: ActiveStoreEnvelope["store"] | null;
  activeRole: ActiveStoreEnvelope["role"] | null;
  myStores: StoreMembership[];
  isLoadingStore: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoaded: isUserLoaded } = useUser();
  const { isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const [location, setLocation] = useLocation();

  const isAuthenticated = !!isSignedIn;
  const isAuthLoading = !isUserLoaded;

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

  useEffect(() => {
    if (isLoading || isLoadingStore) return;
    if (!isAuthenticated) return;
    // No stores at all → must create or join one
    if (myStores && myStores.length === 0) {
      if (location !== "/onboarding") setLocation("/onboarding");
      return;
    }
    // Has stores but no active store selected → pick one
    if (myStores && myStores.length > 0 && !activeStoreEnvelope?.store) {
      if (location !== "/onboarding") setLocation("/onboarding");
    }
  }, [isLoading, isLoadingStore, isAuthenticated, myStores, activeStoreEnvelope, location, setLocation]);

  const logout = async () => {
    await signOut();
  };

  return (
    <AppContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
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
