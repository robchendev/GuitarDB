export type FieldValidationProps =
  | { required: true; error: string | undefined }
  | { required?: false; error?: string | undefined };
