import { generate } from './games';

const [first, count, stride] = process.argv.slice(2).map(Number);
for (let id = first; id < count; id += stride) {
  console.log(JSON.stringify(generate(id)));
}
