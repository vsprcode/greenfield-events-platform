const imageLogoMarkPattern = /^(data:image\/|https?:\/\/|\/)/i;

export function isImageLogoMarkSource(value?: string | null) {
  if (!value) {
    return false;
  }

  return imageLogoMarkPattern.test(value.trim());
}
