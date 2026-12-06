export const entranceEase = [0.22, 1, 0.36, 1] as const;

export function enterOnView(reduced: boolean | null, delay = 0, rise = 18) {
  return {
    initial: reduced ? false as const : {opacity: 0, y: rise},
    whileInView: {opacity: 1, y: 0},
    viewport: {once: true, amount: 0.2},
    transition: {duration: reduced ? 0 : 0.9, delay: reduced ? 0 : delay, ease: entranceEase},
  };
}
