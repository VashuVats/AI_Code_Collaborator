import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { 
            hasError: false, 
            error: null,
            errorInfo: null 
        };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error('Error caught by boundary:', error, errorInfo);
        this.setState({
            error,
            errorInfo
        });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-[#050805] p-4">
                    <div className="bg-[#0a0f0a] border border-red-600 p-8 rounded-lg shadow-lg max-w-2xl w-full text-[#d1f7c4]">
                        <div className="flex items-center gap-3 mb-4">
                            <i className="ri-error-warning-line text-4xl text-red-500"></i>
                            <h1 className="text-2xl font-bold text-red-400">Something went wrong</h1>
                        </div>
                        
                        <p className="mb-4 text-[#7CFFA1]">
                            The application encountered an unexpected error. Please try refreshing the page.
                        </p>

                        {this.state.error && (
                            <details className="mb-4 bg-[#0d140d] p-4 rounded border border-[#133113]">
                                <summary className="cursor-pointer font-semibold text-yellow-400 mb-2">
                                    Error Details
                                </summary>
                                <pre className="text-xs overflow-auto text-red-300">
                                    {this.state.error.toString()}
                                </pre>
                                {this.state.errorInfo && (
                                    <pre className="text-xs overflow-auto mt-2 text-gray-400">
                                        {this.state.errorInfo.componentStack}
                                    </pre>
                                )}
                            </details>
                        )}

                        <div className="flex gap-3">
                            <button
                                onClick={() => window.location.reload()}
                                className="px-4 py-2 bg-[#0f3d0f] text-[#d1f7c4] rounded-md hover:bg-[#145214] transition-colors"
                            >
                                <i className="ri-refresh-line mr-2"></i>
                                Reload Page
                            </button>
                            <button
                                onClick={() => window.location.href = '/'}
                                className="px-4 py-2 bg-[#0d140d] border border-[#133113] text-[#d1f7c4] rounded-md hover:bg-[#0a0f0a] transition-colors"
                            >
                                <i className="ri-home-line mr-2"></i>
                                Go Home
                            </button>
                        </div>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
