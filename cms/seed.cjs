const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const literal = html.match(/const stations = (\[[\s\S]*?\n\]);/);
if (!literal) throw new Error('Zenderlijst ontbreekt in radio.html');
const stations = vm.runInNewContext(literal[1], Object.create(null), {timeout: 1000});
fs.writeFileSync(process.argv[3], JSON.stringify({
  stations: [...stations, ...JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'carnival-expansion.json'),'utf8'))],
  settings: {defaultStation: stations[0].id, showThemes: true, christmasEnabled: true,
    carnivalEnabled: true, carnivalMode: 'auto', carnivalSchedule: {start:'2027-01-07',end:'2027-02-10'}}
}));
