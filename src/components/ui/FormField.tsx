import { type InputHTMLAttributes, forwardRef } from 'react';

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/**
 * A label above a boxed `.field` input. Errors turn the box brick-red and print the message
 * directly below it, never as a floating tooltip.
 */
export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(({ label, error, id, className = '', ...rest }, ref) => {
  const fieldId = id ?? rest.name;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        ref={ref}
        id={fieldId}
        className={`field ${/(^|\s)w-/.test(className) ? '' : 'w-full'} ${error ? 'field-error' : ''} ${className}`}
        aria-invalid={!!error}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...rest}
      />
      {error && (
        <p id={`${fieldId}-error`} className="text-sm text-brick">
          {error}
        </p>
      )}
    </div>
  );
});
FormField.displayName = 'FormField';
