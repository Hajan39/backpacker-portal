import React, {
  createContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

/**
 * Generic context factory for creating consistent React contexts
 */

export interface BaseContextState<TData = any> {
  data: TData;
  loading: boolean;
  error: string | null;
}

export interface BaseContextActions<TData = any> {
  setData: (data: TData | ((prev: TData) => TData)) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  reset: () => void;
}

export interface BaseContextValue<TData = any> extends BaseContextState<TData>, BaseContextActions<TData> { }

export interface ContextFactoryConfig<TData, TActions extends Record<string, any>> {
  name: string;
  initialData: TData;
  useActions?: (state: BaseContextState<TData> & BaseContextActions<TData>) => TActions;
  useEffects?: (state: BaseContextState<TData> & BaseContextActions<TData>) => void;
}

/**
 * Creates a standardized React context with consistent patterns
 * Returns a Context and Provider component that can be used like regular React contexts
 */
export function createStandardContext<TData, TActions extends Record<string, any> = {}>(
  config: ContextFactoryConfig<TData, TActions>
) {
  const { name, initialData, useActions, useEffects } = config;

  // Create context
  const Context = createContext<BaseContextValue<TData> & TActions | undefined>(undefined);

  // Custom hook
  const useContextHook = (): BaseContextValue<TData> & TActions => {
    const context = React.useContext(Context);
    if (!context) {
      throw new Error(`${name} must be used within ${name}Provider`);
    }
    return context;
  };

  // Provider component factory function
  const createProviderComponent = () => {
    const ProviderComponent: React.FC<{ children: ReactNode; initialData?: TData }> = ({
      children,
      initialData: propInitialData,
    }) => {
      const [data, setData] = useState<TData>(propInitialData ?? initialData);
      const [loading, setLoading] = useState(false);
      const [error, setError] = useState<string | null>(null);

      const clearError = useCallback(() => setError(null), []);

      const reset = useCallback(() => {
        setData(propInitialData ?? initialData);
        setLoading(false);
        setError(null);
      }, [propInitialData]);

      const state: BaseContextState<TData> = { data, loading, error };
      const actions: BaseContextActions<TData> = {
        setData,
        setLoading,
        setError,
        clearError,
        reset,
      };

      const baseValue: BaseContextValue<TData> = { ...state, ...actions };

      // Add custom actions if provided
      const customActions = useActions ? useActions(baseValue) : ({} as TActions);
      const value = { ...baseValue, ...customActions };

      // Execute custom effects if provided
      useEffects?.(baseValue);

      return (
        <Context.Provider value={value}>
          {children}
        </Context.Provider>
      );
    };

    ProviderComponent.displayName = `${name}Provider`;
    return ProviderComponent;
  };

  return {
    Context,
    Provider: createProviderComponent(),
    useContext: useContextHook,
  };
}

/**
 * Common async operation wrapper for contexts
 */
export function createAsyncAction<TArgs extends any[], TResult>(
  actionFn: (...args: TArgs) => Promise<TResult>,
  context: {
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    clearError: () => void;
  }
) {
  return async (...args: TArgs): Promise<TResult | null> => {
    const { setLoading, setError, clearError } = context;

    setLoading(true);
    clearError();

    try {
      const result = await actionFn(...args);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  };
}

/**
 * Common CRUD actions factory
 */
export function createCrudActions<TData, TCreate, TUpdate, TFilters = any>(
  service: {
    create?: (data: TCreate) => Promise<TData>;
    getAll?: (filters?: TFilters) => Promise<TData[]>;
    getById?: (id: string) => Promise<TData>;
    update?: (id: string, data: TUpdate) => Promise<TData>;
    delete?: (id: string) => Promise<void>;
  },
  context: {
    data: TData[] | TData;
    setData: (data: TData[] | TData | ((prev: TData[] | TData) => TData[] | TData)) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    clearError: () => void;
  }
) {
  const actions: Record<string, any> = {};

  if (service.create) {
    actions.create = createAsyncAction(
      async (data: TCreate) => {
        const result = await service.create!(data);
        context.setData((prev: any) =>
          Array.isArray(prev) ? [result, ...prev] : result
        );
        return result;
      },
      context
    );
  }

  if (service.getAll) {
    actions.getAll = createAsyncAction(
      async (filters?: TFilters) => {
        const result = await service.getAll!(filters);
        context.setData(result);
        return result;
      },
      context
    );
  }

  if (service.getById) {
    actions.getById = createAsyncAction(
      service.getById,
      context
    );
  }

  if (service.update) {
    actions.update = createAsyncAction(
      async (id: string, data: TUpdate) => {
        const result = await service.update!(id, data);
        context.setData((prev: any) => {
          if (Array.isArray(prev)) {
            return prev.map((item: any) =>
              (item.id === id) ? result : item
            );
          }
          return result;
        });
        return result;
      },
      context
    );
  }

  if (service.delete) {
    actions.delete = createAsyncAction(
      async (id: string) => {
        await service.delete!(id);
        context.setData((prev: any) => {
          if (Array.isArray(prev)) {
            return prev.filter((item: any) => item.id !== id);
          }
          return prev;
        });
        return true;
      },
      context
    );
  }

  return actions;
}
