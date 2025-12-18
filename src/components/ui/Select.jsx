import { ChevronDown } from "lucide-react";
import { createElement } from "react";

const Select = ({
  label,
  options = [],
  value,
  onChange,
  placeholder = "Select an option",
  error,
  helperText,
  icon,
  disabled = false,
  required = false,
  fullWidth = true,
  className = "",
  ...props
}) => {
  const hasIcon = !!icon;
  const baseStyles = `w-full py-2.5 pr-10 text-sm bg-white dark:bg-gray-800 border rounded-lg appearance-none transition-all duration-200 focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed ${
    hasIcon ? "pl-10" : "px-4"
  }`;

  const borderStyles = error
    ? "border-red-500 focus:ring-red-500 focus:border-red-500"
    : "border-gray-300 dark:border-gray-600 focus:ring-primary-500 focus:border-primary-500";

  return (
    <div className={`${fullWidth ? "w-full" : ""} ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
            {typeof icon === "function"
              ? createElement(icon, { size: 18 })
              : icon}
          </div>
        )}

        <select
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`${baseStyles} ${borderStyles}`}
          {...props}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
          <ChevronDown size={18} />
        </div>
      </div>

      {error && (
        <p className="mt-1.5 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      {helperText && !error && (
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          {helperText}
        </p>
      )}
    </div>
  );
};

export default Select;
