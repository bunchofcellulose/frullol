import { inPapers, integrals, paperName } from './data';
import { ratingOf, TOTAL } from './rating';

/** Text with maths between dollar signs, or bare maths put between them. */
const maths = (s: string, text?: 1) => (text ? s : `$${s}$`);

/** What Claude is asked about an integral. */
export function prompt(n: number): string {
	const x = integrals[n - 1];
	const paper = inPapers.get(n)?.[0];
	return [
		'Show me a concise solution to this integration bee problem.',
		`Problem: $\\displaystyle ${x.q}$${x.c ? `\nCondition: ${x.c}` : ''}\nExpected answer: ${maths(x.a, x.t)}`,
		`Difficulty: ${ratingOf(n)}, where the easiest are ${ratingOf(1)} and the hardest ${ratingOf(TOTAL)}.${paper ? ` From ${paperName(paper)}.` : ''}`,
		`It has to be done by hand in a few minutes, with no calculator, table or computer algebra. These methods are allowed:
- algebra first: completing the square, long division, partial fractions, rationalising, adding and subtracting a term
- substitution, including trigonometric, hyperbolic, Euler, tan(x/2) and x -> 1/x
- integration by parts, the DI table, reduction formulas, spotting a product or quotient rule
- symmetry: odd and even parts, x -> a+b-x, periodicity, inverse function pairs
- splitting at the jumps of floor, fractional part, absolute value, max and min
- differentiating under the integral sign, a parameter, swapping the order of a double integral
- power, geometric and Fourier series, telescoping, limits as Riemann sums
- standard results: Gaussian, Gamma, Beta, zeta, Wallis, Dirichlet, Fresnel, Frullani, Glasser's master theorem
Use contour integration only if nothing shorter works.`,
		'Start with the key idea in one line. Then give only the steps needed to follow it, each with its working, and name any standard result you quote. Take the shortest route. End with the answer and check that it agrees with the expected one, up to a constant or an equivalent form. If it does not agree, say so.'
	].join('\n\n');
}

export const claudeLink = (n: number) => `https://claude.ai/new?q=${encodeURIComponent(prompt(n))}`;
