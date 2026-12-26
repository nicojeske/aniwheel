import React, {useEffect, useState} from "react";
import {CheckIcon, LinkIcon} from "@heroicons/react/24/solid";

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
            onFocus={event => event.target.select()}
            className="field-input sm:w-72"
        />;
    }
    const Icon = status === 'copied' ? CheckIcon : LinkIcon;
    return (
        <button onClick={copy} className="btn-accent">
            <Icon className="h-5 w-5"/>
            <span aria-live="polite">{status === 'copied' ? 'Link copied' : 'Copy link'}</span>
        </button>
    );
}
