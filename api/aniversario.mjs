import { answer } from '../servidor/routes.mjs';

// Everything the anniversary asks to its server comes here: see vercel.json.
export default { fetch: answer };
