export const COLOURS = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'cyan', 'purple', 'pink'];
export const nameOfColour = (colour: string) => colour[0].toUpperCase() + colour.slice(1);
export const colourOf = (colour: string) => ({'--v': `var(--v-${colour})`});
