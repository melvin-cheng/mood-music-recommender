import { useEffect, useState } from 'react';
import type { ComponentProps } from 'react';
import { getPhotoUrl } from '../api';

// An <img> for an entry's private photo. Takes the same props as <img>, except src.
export function EntryPhoto({ entryId, alt, ...props }: { entryId: number; alt: string } & ComponentProps<'img'>) {
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    getPhotoUrl(entryId).then(
      (loaded) => current && setUrl(loaded),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [entryId]);

  return <img {...props} src={url} alt={failed ? 'This photo couldn’t be loaded' : url ? alt : ''} />;
}
