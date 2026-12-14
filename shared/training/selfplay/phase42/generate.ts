import { generate } from './games';
const [offset, stride, end] = process.argv.slice(2).map(Number);
for (let i = offset; i < end; i += stride) console.log(JSON.stringify(generate(i)));
