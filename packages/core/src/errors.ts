export class TenonError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "TenonError";
  }
}

export class SchemaValidationError extends TenonError {
  constructor(message: string) {
    super(message, "SCHEMA_VALIDATION");
    this.name = "SchemaValidationError";
  }
}

export class RecordValidationError extends TenonError {
  constructor(message: string) {
    super(message, "RECORD_VALIDATION");
    this.name = "RecordValidationError";
  }
}

export class ProjectError extends TenonError {
  constructor(message: string) {
    super(message, "PROJECT_ERROR");
    this.name = "ProjectError";
  }
}

export class StorageError extends TenonError {
  constructor(message: string) {
    super(message, "STORAGE_ERROR");
    this.name = "StorageError";
  }
}

export class NotFoundError extends TenonError {
  constructor(message: string) {
    super(message, "NOT_FOUND");
    this.name = "NotFoundError";
  }
}
