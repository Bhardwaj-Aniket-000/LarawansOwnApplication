import { FileQuestion } from "lucide-react";
import Button from "./Button";

const EmptyState = ({
  icon: Icon = FileQuestion,
  title = "No data found",
  description,
  action,
  actionLabel,
  onAction,
  className = "",
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
    >
      <div className="w-16 h-16 mb-4 text-gray-400 dark:text-gray-600">
        <Icon size={64} strokeWidth={1.5} />
      </div>

      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
        {title}
      </h3>

      {description && (
        <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md mb-6">
          {description}
        </p>
      )}

      {(action || (actionLabel && onAction)) && (
        <div>
          {action ? (
            <Button variant="primary" onClick={action.onClick}>
              {action.label}
            </Button>
          ) : (
            <Button variant="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
