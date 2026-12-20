/** For links that leave the site */
export const external = { target: '_blank', rel: 'noopener noreferrer' };
export const telLink = (phone) => `tel:${phone.replace(/[^0-9]/g, '')}`;
