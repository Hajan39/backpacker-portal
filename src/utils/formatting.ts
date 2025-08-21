export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
};

// Constants for time calculations
const MILLISECONDS_IN_SECOND = 1000;
const SECONDS_IN_MINUTE = 60;
const SECONDS_IN_HOUR = 3600;
const SECONDS_IN_DAY = 86_400;
const SECONDS_IN_WEEK = 604_800;

export const formatRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffInSeconds = Math.floor(
    (now.getTime() - date.getTime()) / MILLISECONDS_IN_SECOND
  );

  if (diffInSeconds < SECONDS_IN_MINUTE) {
    return 'just now';
  }
  if (diffInSeconds < SECONDS_IN_HOUR) {
    return `${Math.floor(diffInSeconds / SECONDS_IN_MINUTE)} minutes ago`;
  }
  if (diffInSeconds < SECONDS_IN_DAY) {
    return `${Math.floor(diffInSeconds / SECONDS_IN_HOUR)} hours ago`;
  }
  if (diffInSeconds < SECONDS_IN_WEEK) {
    return `${Math.floor(diffInSeconds / SECONDS_IN_DAY)} days ago`;
  }

  return formatDate(date);
};

export const formatSalary = (salary: string): string => {
  // Simple salary formatting - can be enhanced
  return salary;
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.substring(0, maxLength)}...`;
};
