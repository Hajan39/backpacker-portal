import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Cpu,
  HardDrive,
  Monitor,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePerformanceMonitor } from '../../hooks/use-performance-monitor';

type PerformanceMonitorProps = {
  className?: string;
  showDetails?: boolean;
  showSuggestions?: boolean;
};

const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  className = '',
  showDetails = true,
  showSuggestions = true,
}) => {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const { metrics, status, suggestions } = usePerformanceMonitor({
    enabled: true,
    interval: 2000,
  });

  const getStatusIcon = (status: 'good' | 'warning' | 'critical') => {
    switch (status) {
      case 'good':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: 'good' | 'warning' | 'critical') => {
    switch (status) {
      case 'good':
        return 'text-green-600 bg-green-100';
      case 'warning':
        return 'text-yellow-600 bg-yellow-100';
      case 'critical':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusText = (status: 'good' | 'warning' | 'critical') => {
    switch (status) {
      case 'good':
        return t('performance.status.good', 'Good');
      case 'warning':
        return t('performance.status.warning', 'Warning');
      case 'critical':
        return t('performance.status.critical', 'Critical');
      default:
        return t('performance.status.unknown', 'Unknown');
    }
  };

  return (
    <div
      className={`rounded-lg border border-gray-200 bg-white p-4 ${className}`}
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Monitor className="h-5 w-5 text-gray-600" />
          <h3 className="font-medium text-gray-900 text-sm">
            {t('performance.monitor.title', 'Performance Monitor')}
          </h3>
        </div>
        <button
          className="text-gray-400 transition-colors hover:text-gray-600"
          onClick={() => setIsExpanded(!isExpanded)}
          type="button"
        >
          {isExpanded ? '−' : '+'}
        </button>
      </div>

      {/* Quick Stats */}
      <div className="mb-4 grid grid-cols-3 gap-4">
        {/* DOM Nodes */}
        <div className="text-center">
          <div className="mb-1 flex items-center justify-center gap-1">
            <Activity className="h-4 w-4 text-blue-500" />
            <span className="text-gray-500 text-xs">
              {t('performance.metrics.domNodes', 'DOM Nodes')}
            </span>
          </div>
          <div className="font-semibold text-gray-900 text-lg">
            {metrics.domNodes.toLocaleString()}
          </div>
          <div
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium text-xs ${getStatusColor(status.domNodes)}`}
          >
            {getStatusIcon(status.domNodes)}
            {getStatusText(status.domNodes)}
          </div>
        </div>

        {/* Memory Usage */}
        <div className="text-center">
          <div className="mb-1 flex items-center justify-center gap-1">
            <HardDrive className="h-4 w-4 text-purple-500" />
            <span className="text-gray-500 text-xs">
              {t('performance.metrics.memory', 'Memory')}
            </span>
          </div>
          <div className="font-semibold text-gray-900 text-lg">
            {metrics.memoryUsage} MB
          </div>
          <div
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium text-xs ${getStatusColor(status.memoryUsage)}`}
          >
            {getStatusIcon(status.memoryUsage)}
            {getStatusText(status.memoryUsage)}
          </div>
        </div>

        {/* FPS */}
        <div className="text-center">
          <div className="mb-1 flex items-center justify-center gap-1">
            <Zap className="h-4 w-4 text-green-500" />
            <span className="text-gray-500 text-xs">FPS</span>
          </div>
          <div className="font-semibold text-gray-900 text-lg">
            {metrics.fps}
          </div>
          <div
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium text-xs ${getStatusColor(status.fps)}`}
          >
            {getStatusIcon(status.fps)}
            {getStatusText(status.fps)}
          </div>
        </div>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="space-y-4 border-t pt-4">
          {/* Render Time */}
          {showDetails && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-gray-500" />
                <span className="text-gray-600 text-sm">
                  {t('performance.metrics.renderTime', 'Render Time')}
                </span>
              </div>
              <span className="font-medium text-gray-900 text-sm">
                {metrics.renderTime.toFixed(2)}ms
              </span>
            </div>
          )}

          {/* Last Update */}
          <div className="flex items-center justify-between">
            <span className="text-gray-500 text-sm">
              {t('performance.metrics.lastUpdate', 'Last Update')}
            </span>
            <span className="text-gray-900 text-sm">
              {new Date(metrics.timestamp).toLocaleTimeString()}
            </span>
          </div>

          {/* Optimization Suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <div>
              <h4 className="mb-2 font-medium text-gray-900 text-sm">
                {t('performance.suggestions.title', 'Optimization Suggestions')}
              </h4>
              <ul className="space-y-1">
                {suggestions.map((suggestion, index) => (
                  <li
                    className="flex items-start gap-2 text-gray-600 text-xs"
                    key={index}
                  >
                    <span className="mt-1 text-blue-500">•</span>
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PerformanceMonitor;
