type PhotoPickerProps = {
  photos: string[];
  picked?: string[];
  /** Without it the photos are only shown. */
  onChange?: (picked: string[]) => void;
};

const WEB = /^https?:\/\//;

export function PhotoPicker({
  photos,
  picked = [],
  onChange,
}: PhotoPickerProps) {
  return (
    <ul className="flex flex-wrap gap-2">
      {photos
        .filter((url) => WEB.test(url))
        .map((url, index) => {
          const picture = (
            <img
              alt={`Fotka ${index + 1}`}
              className="size-24 rounded-lg border object-cover"
              height={96}
              loading="lazy"
              referrerPolicy="no-referrer"
              src={url}
              width={96}
            />
          );
          return (
            <li key={url}>
              {onChange ? (
                <label className="relative block cursor-pointer">
                  <input
                    checked={picked.includes(url)}
                    className="absolute top-1 left-1 size-6 accent-danger"
                    onChange={(event) =>
                      onChange(
                        event.target.checked
                          ? [...picked, url]
                          : picked.filter((other) => other !== url)
                      )
                    }
                    type="checkbox"
                  />
                  {picture}
                </label>
              ) : (
                <a
                  className="block"
                  href={url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {picture}
                </a>
              )}
            </li>
          );
        })}
    </ul>
  );
}
