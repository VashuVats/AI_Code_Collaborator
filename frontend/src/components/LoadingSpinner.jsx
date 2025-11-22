import React from 'react';

const LoadingSpinner = ({ message = 'Loading...', size = 'medium' }) => {
    const sizeClasses = {
        small: 'w-4 h-4',
        medium: 'w-8 h-8',
        large: 'w-12 h-12'
    };

    return (
        <div className="flex flex-col items-center justify-center gap-3">
            <div className={`${sizeClasses[size]} border-4 border-[#133113] border-t-[#7CFFA1] rounded-full animate-spin`}></div>
            {message && <p className="text-[#7CFFA1] text-sm">{message}</p>}
        </div>
    );
};

export default LoadingSpinner;
