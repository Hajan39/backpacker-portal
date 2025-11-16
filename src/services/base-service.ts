import { type ErrorContext, logError } from "@/utils/error-logger";

/**
 * Base service class providing common CRUD operations and error handling
 */
export abstract class BaseService {
  protected tableName: string;
  protected serviceName: string;

  constructor(tableName: string, serviceName: string) {
    this.tableName = tableName;
    this.serviceName = serviceName;
  }

  /**
   * Execute a Supabase query with standardized error handling
   */
  protected async executeQuery<T>(
    queryBuilder: () => Promise<{ data: T | null; error: any }>,
    operation: string,
    context?: ErrorContext
  ): Promise<T> {
    try {
      const { data, error } = await queryBuilder();

      if (error) {
        const errorMessage = `Failed to ${operation}: ${error.message}`;
        logError(new Error(errorMessage), "medium", {
          service: this.serviceName,
          operation,
          table: this.tableName,
          ...context,
        });
        throw new Error(errorMessage);
      }

      return data as T;
    } catch (error) {
      // Re-throw if already logged
      if (error instanceof Error && error.message.includes("Failed to")) {
        throw error;
      }

      // Log unexpected errors
      const errorMessage = `Unexpected error in ${operation}`;
      logError(
        error instanceof Error ? error : new Error(errorMessage),
        "high",
        {
          service: this.serviceName,
          operation,
          table: this.tableName,
          ...context,
        }
      );

      throw error instanceof Error ? error : new Error(errorMessage);
    }
  }

  /**
   * Execute a query that expects a single result
   */
  protected async executeSingleQuery<T>(
    queryBuilder: () => Promise<{ data: T | null; error: any }>,
    operation: string,
    notFoundMessage = "Record not found",
    context?: ErrorContext
  ): Promise<T> {
    const result = await this.executeQuery(queryBuilder, operation, context);

    if (!result) {
      throw new Error(notFoundMessage);
    }

    return result;
  }

  /**
   * Execute a query that returns an array
   */
  protected async executeListQuery<T>(
    queryBuilder: () => Promise<{ data: T[] | null; error: any }>,
    operation: string,
    context?: ErrorContext
  ): Promise<T[]> {
    const result = await this.executeQuery(queryBuilder, operation, context);
    return result || [];
  }

  /**
   * Create a new record - to be implemented by concrete services
   */
  protected async create<TData, TResult = TData>(
    _data: TData,
    _operation = "create record",
    _context?: any
  ): Promise<TResult> {
    throw new Error("create method must be implemented by concrete service");
  }

  /**
   * Get a single record by ID - to be implemented by concrete services
   */
  protected async getById<T>(
    _id: string,
    _operation = "get record",
    _context?: any
  ): Promise<T> {
    throw new Error("getById method must be implemented by concrete service");
  }

  /**
   * Get multiple records - to be implemented by concrete services
   */
  protected async getMany<T>(
    _filters: Record<string, any> = {},
    _operation = "get records",
    _context?: any
  ): Promise<T[]> {
    throw new Error("getMany method must be implemented by concrete service");
  }

  /**
   * Update a record - to be implemented by concrete services
   */
  protected async update<TData, TResult = TData>(
    _id: string,
    _data: Partial<TData>,
    _operation = "update record",
    _context?: any
  ): Promise<TResult> {
    throw new Error("update method must be implemented by concrete service");
  }

  /**
   * Delete a record - to be implemented by concrete services
   */
  protected async delete(
    _id: string,
    _operation = "delete record",
    _context?: any
  ): Promise<void> {
    throw new Error("delete method must be implemented by concrete service");
  }
}
