import React, { ReactNode } from 'react';

interface NutritionCardProps {
  icon: React.ComponentType<{ className?: string }>;
  value: number | string;
  unit: string;
  label: string;
  color: string;
  current: number;
  target: number;
}

export const NutritionCard: React.FC<NutritionCardProps> = ({ 
  icon: Icon, 
  value, 
  unit, 
  label, 
  color, 
  current, 
  target 
}) => {
  const percentage = (Number(current) / Number(target)) * 100;
  
  return (
    <div className={`border rounded-lg p-4 bg-white ${color}`}>
      <div className="flex items-center justify-between mb-3">
        <Icon className="w-5 h-5" />
        <span className="text-sm font-semibold">{label}</span>
      </div>
      
      <div className="mb-3">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-gray-500">{unit}</p>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-green-500 h-2 rounded-full transition-all"
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      
      <p className="text-xs text-gray-600 mt-2">
        {current}/{target} {unit}
      </p>
    </div>
  );
};
