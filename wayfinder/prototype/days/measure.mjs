// PROTOTYPE. node measure.mjs: rows and space for the days, in a SQLite file as Cloudflare D1 uses it.
import { DatabaseSync } from 'node:sqlite';
import { deflateRawSync } from 'node:zlib';
import { rmSync, statSync } from 'node:fs';
import { run } from './run.mjs';
import { LONG } from './days.mjs';
const YEARS = 30, FROM = 20, NIGHT = 24 / 8.4;             // years of Ordaren in one of our days
const open = (name) => { rmSync(name, { force: true }); return new DatabaseSync(name); };
const files = ['one-by-one', 'packed'].map((name) => `/tmp/${name}.db`);
const [one, packed] = files.map(open);
one.exec('create table journeys(id integer primary key, road int, back int, kind int, leaves int, there int, carts int, people int, robbed int); create index by_start on journeys(leaves); begin');
packed.exec(`create table days(day integer primary key, walks blob); create table events(id integer primary key, kind text, start int, end int, place text, data text);
  create index by_start on events(start); create index by_place on events(place, start); create table people(person int, event int, primary key(person, event)) without rowid; create table years(year integer primary key, state blob); begin`);
const count = { walks: 0, walkRows: 0, days: 0, events: 0, people: 0, years: 0 };
const a = one.prepare('insert into journeys(road,back,kind,leaves,there,carts,people,robbed) values(?,?,?,?,?,?,?,?)');
const b = packed.prepare('insert into days values(?,?)'), c = packed.prepare('insert into events(kind,start,end,place,data) values(?,?,?,?,?)'), d = packed.prepare('insert or ignore into people values(?,?)'), y = packed.prepare('insert into years values(?,?)');
run(4, FROM + YEARS, ({ half, food, events, walks }) => {
  if (half < FROM * 2) return;
  const all = walks(); count.walks += all.length;
  for (const w of all) a.run(w.road, w.back, w.kind, w.leaves, w.there, w.carts, w.people, w.robbed);
  for (const [day, list] of Object.entries(Object.groupBy(all, ({ leaves }) => Math.floor(leaves / LONG)))) {
    b.run(+day, deflateRawSync(JSON.stringify(list.map((w) => [w.road * 2 + w.back, w.kind, w.leaves % LONG, w.robbed ? w.robbed - w.leaves : 0]).sort((p, q) => p[0] - q[0]).flat()))); count.days++;
  }
  for (const { what, start, end, place, fights, leaders, rule, ...rest } of events) {
    const { lastInsertRowid: id } = c.run(what, start, end, place ?? null, JSON.stringify(rest)); count.events++;
    for (const key of ['who', 'before', 'loser', 'regent', 'with', 'holds', 'heir']) if (/^\d+$/.test(rest[key] ?? '')) count.people += Number(d.run(+rest[key], id).changes);
  }
  if (half % 2) { y.run(half >> 1, deflateRawSync(JSON.stringify(food))); count.years++; }
});
one.exec('commit; vacuum'); packed.exec('commit; vacuum');
const [big, small] = files.map((file) => statSync(file).size / YEARS), per = (n) => n / YEARS;
const rows = { 'one by one, with one index': per(count.walks) * 2, 'packed, with events, indexes, people and years': per(count.days) + per(count.events) * 3 + per(count.people) + 1 };
console.log('in one year:', Object.fromEntries(Object.entries(count).map(([k, n]) => [k, Math.round(per(n))])));
Object.entries(rows).forEach(([name, n], i) => { const kb = [big, small][i] / 1024; console.log(`${name}: ${Math.round(n * NIGHT).toLocaleString('en')} rows written in one night, ${Math.round(kb)} KB a year, ${(kb * NIGHT / 1024).toFixed(2)} MB a night. 500 MB are full after ${Math.round(500 * 1024 / kb / NIGHT)} of our days, ${Math.round(500 * 1024 / kb)} years of Ordaren.`); });
const size = (sql) => packed.prepare(sql).get().n; console.log('KB a year: walks', size('select sum(length(walks))/1024.0 n from days') / YEARS, 'events', size('select sum(length(data))/1024.0 n from events') / YEARS, 'state', size('select sum(length(state))/1024.0 n from years') / YEARS);
