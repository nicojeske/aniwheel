import React, {useEffect, useState} from "react";

export default function CopyLinkButton({code}: { code: string }) {
    const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

    useEffect(() => {
        if (status !== 'copied') return;
        const timer = setTimeout(() => setStatus('idle'), 2000);
        return () => clearTimeout(timer);
    }, [status]);

    const link = () => `${location.origin}/r/${code}`;
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(link());
            setStatus('copied');
        } catch {
            setStatus('failed');
        }
    };

    if (status === 'failed') {
        return <input
            readOnly
            value={link()}
            aria-label="Room link"
            onFocus={e => e.target.select()}
            className="px-3 py-2 rounded-lg bg-gray-800 border border-gray-600"
        />;
    }
    return (
        <button onClick={copy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-medium transition-colors">
            {status === 'copied' ? 'Link copied' : 'Copy link'}
        </button>
    );
}
