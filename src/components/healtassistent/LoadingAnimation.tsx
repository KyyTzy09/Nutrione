"use client";

export function LoadingAnimation() {
  return (
    <div className="flex items-start gap-3 animate-fadeIn">
      <div className="w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center shrink-0 shadow-sm">
        <span className="text-sm font-bold text-gray-900">AI</span>
      </div>
      <div className="bg-gray-100 rounded-2xl p-4 flex gap-2 items-center shadow-sm">
        <span 
          className="w-2.5 h-2.5 bg-gray-500 rounded-full animate-bounce" 
          style={{ animationDelay: '0s' }} 
        />
        <span 
          className="w-2.5 h-2.5 bg-gray-500 rounded-full animate-bounce" 
          style={{ animationDelay: '0.15s' }} 
        />
        <span 
          className="w-2.5 h-2.5 bg-gray-500 rounded-full animate-bounce" 
          style={{ animationDelay: '0.3s' }} 
        />
      </div>
    </div>
  );
}
